async function start() {
  const response = await fetch('/api/simulator/model')
  if (!response.ok) throw new Error()
  Object.assign(globalThis, { simulatorModel: await response.json() })
  await import('./main')
}
start().catch(() => {
  document.getElementById('root')!.textContent =
    'The simulator could not load its Python backend. Start the project server and reload this page.'
})
