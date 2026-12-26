import { parseWithZod } from '@conform-to/zod/v4'
import { Hono } from 'hono'
import * as z from 'zod'
import { conformValidator } from '.'

describe('Malformed form body', () => {
  const app = new Hono()
  app.post(
    '/author',
    conformValidator((formData) =>
      parseWithZod(formData, { schema: z.object({ name: z.string() }) })
    ),
    (c) => c.json({ name: c.req.valid('form').value.name })
  )

  const multipart =
    '--abc\r\nContent-Disposition: form-data; name="name"\r\n\r\nSpace Cat\r\n--abc--\r\n'

  it.each([
    ['the Content-Type has no boundary', 'multipart/form-data', multipart],
    ['the body is not multipart', 'multipart/form-data; boundary=abc', 'name=Space+Cat'],
    ['the body uses another boundary', 'multipart/form-data; boundary=xyz', multipart],
    ['the body is empty', 'multipart/form-data; boundary=abc', ''],
  ])('returns 400 when %s', async (_, contentType, body) => {
    const res = await app.request('/author', {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body,
    })
    expect(res.status).toBe(400)
    expect(await res.text()).toMatch(/^Malformed FormData request\./)
  })
})
