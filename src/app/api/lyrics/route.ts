import { NextResponse } from 'next/server'
import { readFile } from 'fs/promises'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const filePath = searchParams.get('path')

  if (!filePath) {
    return NextResponse.json({ error: 'path obrigatório' }, { status: 400 })
  }

  // Segurança mínima: só permite arquivos .lrc
  if (!filePath.endsWith('.lrc')) {
    return NextResponse.json({ error: 'Tipo de arquivo não permitido' }, { status: 403 })
  }

  try {
    const content = await readFile(filePath, 'utf-8')
    return new NextResponse(content, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  } catch {
    return NextResponse.json({ error: 'Arquivo não encontrado' }, { status: 404 })
  }
}