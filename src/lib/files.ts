/**
 * In-memory file contents for attachments of this browser session, so they
 * can be sent to the model. Kept out of persisted state on purpose: files can
 * be large and private. After a reload only small image previews remain.
 */
const files = new Map<string, File>()

export const rememberFile = (id: string, f: File) => files.set(id, f)
export const fileFor = (id: string) => files.get(id)

export function readBase64(f: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
    r.onerror = () => reject(r.error)
    r.readAsDataURL(f)
  })
}
