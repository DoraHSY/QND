import fs from 'fs'
import path from 'path'
import { NextResponse } from 'next/server'
import mime from 'mime-types'

export async function GET(
  req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  // ✅ 正确解包 params（Next.js 新规范）
  const { path: pathSegments } = await context.params

  // ✅ 对 URL segment 做 decode（关键）
  const relativePath = pathSegments
    .map(segment => decodeURIComponent(segment))
    .join(path.sep)

  const filePath = path.join(
    process.cwd(),
    '..',
    'data',
    'dishes',
    relativePath
  )

  if (!fs.existsSync(filePath)) {
    return new NextResponse('Not found', { status: 404 })
  }

  const buffer = fs.readFileSync(filePath)

  // ✅ 自动识别 MIME
  const contentType = mime.lookup(filePath) || 'application/octet-stream'

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400',
    },
  })
}
