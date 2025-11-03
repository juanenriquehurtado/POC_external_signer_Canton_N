import http from 'http'
const PORT = 3001
const s = http.createServer((req,res)=>res.end('ok'))

s.listen(PORT, '0.0.0.0', ()=>{
  console.log('diag server listening', s.address())
})

process.on('uncaughtException', e=>{ console.error('diag uncaught', e) })
process.on('unhandledRejection', e=>{ console.error('diag unhandled', e) })
