import fetch from 'node-fetch'

const url = process.argv[2] || 'http://127.0.0.1:3000/mock-scan'

async function main(){
  try{
    const res = await fetch(url)
    const j = await res.json()
    console.log('fetch ok', j)
  }catch(e){
    console.error('fetch error', e.message)
    process.exit(1)
  }
}

main()
