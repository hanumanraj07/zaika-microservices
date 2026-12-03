const amqp = require('amqplib');
const mongoose = require('mongoose');
const Projection = mongoose.model('OrderProjection', new mongoose.Schema({
  orderId: { type: Number, unique: true }, restaurantId: String, status: String, eventId: Number, updatedAt: Date
}));
// This read model is advisory. PostgreSQL remains authoritative for transitions.
exports.start = () => {
  let connection, connecting = false, stopped = false;
  const connect = async () => {
    if (!process.env.RABBITMQ_URL || connection || connecting || stopped) return;
    connecting = true;
    try {
      connection = await amqp.connect(process.env.RABBITMQ_URL);
      connection.on('error', () => {});
      connection.on('close', () => { connection = null; });
      const channel = await connection.createChannel();
      channel.on('error', () => {});
      await channel.assertQueue('zaika.order-events.dead', { durable: true });
      await channel.assertQueue('zaika.order-events', { durable: true });
      await channel.prefetch(1);
      await channel.consume('zaika.order-events', async message => {
        if (!message) return;
        try {
          const event = JSON.parse(message.content.toString());
          const eventId = Number(message.properties.messageId);
          if (!Number.isInteger(event.orderId) || !Number.isSafeInteger(eventId) || !event.status) throw new SyntaxError('Invalid order event');
          // A single atomic pipeline update makes redelivery and out-of-order events harmless.
          await Projection.updateOne({ orderId: event.orderId }, [{ $set: {
            orderId: event.orderId,
            restaurantId: { $cond: [{ $gt: [eventId, { $ifNull: ['$eventId', 0] }] }, event.restaurantId, '$restaurantId'] },
            status: { $cond: [{ $gt: [eventId, { $ifNull: ['$eventId', 0] }] }, event.status, '$status'] },
            updatedAt: { $cond: [{ $gt: [eventId, { $ifNull: ['$eventId', 0] }] }, '$$NOW', '$updatedAt'] },
            eventId: { $max: [eventId, { $ifNull: ['$eventId', 0] }] }
          } }], { upsert: true });
          channel.ack(message);
        } catch (err) {
          if (err instanceof SyntaxError) {
            channel.sendToQueue('zaika.order-events.dead', message.content, { persistent: true });
            channel.ack(message);
          } else { console.error('Order projection failed:', err.message); await connection?.close().catch(() => {}); }
        }
      });
    } catch (err) { console.error('Order inbox retry pending:', err.message); await connection?.close().catch(() => {}); connection = null; }
    finally { connecting = false; }
  };
  const timer = setInterval(connect, 5000); connect();
  return () => { stopped = true; clearInterval(timer); connection?.close().catch(() => {}); };
};
