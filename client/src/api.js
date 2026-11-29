async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  })
  if (response.status === 204) return null

  const data = await response.json().catch(() => ({}))
  // Logged out on the server (e.g. the session expired): let the app re-check and show the login page
  if (response.status === 401) window.dispatchEvent(new Event('pocketpal:logged-out'))
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`)
  return data
}

export const api = {
  get: (path) => request(path),
  post: (path, body = {}) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
  // Sends the image file itself; the server stores it on Cloudinary and returns { url }
  upload: async (file) => {
    const response = await fetch('/api/uploads', {
      method: 'POST',
      headers: { 'Content-Type': file.type },
      body: file
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || `Upload failed (${response.status})`)
    return data
  }
}
