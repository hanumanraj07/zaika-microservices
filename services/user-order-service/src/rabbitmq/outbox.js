const amqp = require('amqplib');
const {pool} = require('../config/db');
exports.start = () => {
 let connection,channel,running=false,stopped=false;
 const tick = async () => {
  if (running || stopped || !process.env.RABBITMQ_URL) return;
  running=true; let client;
  try {
   if (!channel) {
    connection=await amqp.connect(process.env.RABBITMQ_URL);
    connection.on('error',()=>{}); connection.on('close',()=>{channel=null;});
    channel=await connection.createConfirmChannel();
    channel.on('error',()=>{}); channel.on('close',()=>{channel=null;});
    await channel.assertQueue('zaika.order-events',{durable:true});
   }
   client=await pool.connect(); await client.query('BEGIN');
   const {rows}=await client.query('SELECT id,event FROM outbox WHERE published_at IS NULL ORDER BY id LIMIT 50 FOR UPDATE SKIP LOCKED');
   for (const row of rows) {
    await new Promise((resolve,reject)=>channel.sendToQueue('zaika.order-events',Buffer.from(JSON.stringify(row.event)),{persistent:true,messageId:String(row.id)},err=>err?reject(err):resolve()));
    await client.query('UPDATE outbox SET published_at=NOW() WHERE id=$1',[row.id]);
   }
   await client.query('COMMIT');
  } catch(err) {
   if(client) await client.query('ROLLBACK').catch(()=>{});
   channel=null; if(connection) await connection.close().catch(()=>{});
   console.error('Outbox retry pending:',err.message);
  } finally { client?.release(); running=false; }
 };
 const timer=setInterval(tick,3000); tick();
 return ()=>{stopped=true;clearInterval(timer);connection?.close().catch(()=>{});};
};