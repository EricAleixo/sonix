import { NextResponse } from 'next/server'
import os from 'os'

export async function GET() {
  try {
    const ip = getLocalIp()
    const port = process.env.PORT ?? 3000
    const baseUrl = `http://${ip}:${port}`
    return NextResponse.json({ baseUrl })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Erro ao obter IP' }, { status: 500 })
  }
}

function getLocalIp(): string {
  const interfaces = os.networkInterfaces()
  for (const iface of Object.values(interfaces)) {
    for (const info of iface ?? []) {
      if (info.family === 'IPv4' && !info.internal) {
        return info.address
      }
    }
  }
  return '127.0.0.1'
}