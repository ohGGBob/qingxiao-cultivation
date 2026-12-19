/** Called only for a player-requested local export. The browser owns the file dialog. */
export function requestDownload(data:Blob,filename:string) {
  const url=URL.createObjectURL(data)
  const link=document.createElement('a')
  link.href=url
  link.download=filename
  try {
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),5000)
  }
}
