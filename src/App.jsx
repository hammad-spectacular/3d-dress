import { useEffect, useRef, useState } from 'react'
import { isTryOnConfigured, runTryOn } from './services/tryOnApi'
import './App.css'

const GARMENTS = Array.from({ length: 12 }, (_, i) => ({
  id: `garment-${String(i + 1).padStart(2, '0')}`,
  name: `Piece ${String(i + 1).padStart(2, '0')}`,
  image: `/garments/garment-${String(i + 1).padStart(2, '0')}.jpg`,
}))

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

function readAsFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not read that file.'))
    reader.readAsDataURL(file)
  })
}

function App() {
  const [step, setStep] = useState('upload') // upload | garment | processing | result | error
  const [personFile, setPersonFile] = useState(null)
  const [personPreview, setPersonPreview] = useState(null)
  const [garment, setGarment] = useState(null)
  const [resultUrl, setResultUrl] = useState(null)
  const [error, setError] = useState('')
  const personInput = useRef(null)
  const garmentInput = useRef(null)
  const resultUrlRef = useRef(null)

  useEffect(() => {
    resultUrlRef.current = resultUrl
    return () => {
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
    }
  }, [resultUrl])

  const configured = isTryOnConfigured()

  async function onPersonChange(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!ACCEPTED.includes(file.type)) {
      setError('Please upload a JPEG, PNG, or WebP image.')
      return
    }
    setError('')
    setPersonFile(file)
    setPersonPreview(await readAsFile(file))
    setStep('garment')
  }

  async function onGarmentUpload(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!ACCEPTED.includes(file.type)) {
      setError('Please upload a JPEG, PNG, or WebP image.')
      return
    }
    setError('')
    const preview = await readAsFile(file)
    setGarment({ name: file.name, preview, file })
  }

  async function run() {
    if (!personFile || !garment || !configured) return
    setError('')
    setStep('processing')
    try {
      const garmentFile = garment.file || (await (await fetch(garment.preview)).blob())
      const garmentName = garment.file ? garment.file.name : `${garment.id}.jpg`
      const g = new File([garmentFile], garmentName, { type: garmentFile.type || 'image/jpeg' })
      const url = await runTryOn({ person: personFile, garment: g })
      setResultUrl(url)
      setStep('result')
    } catch (err) {
      setError(err.message || 'Try-on failed. Please try again.')
      setStep('error')
    }
  }

  function reset() {
    setStep('upload')
    setGarment(null)
    setError('')
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl)
      setResultUrl(null)
    }
  }

  function download() {
    if (!resultUrl) return
    const a = document.createElement('a')
    a.href = resultUrl
    a.download = 'la-facon-tryon.jpg'
    a.click()
  }

  return (
    <div className="app">
      <header className="nav">
        <div className="brand">La Façon</div>
        <div className="tagline">Virtual try-on studio</div>
      </header>

      <main>
        {step === 'upload' && (
          <section className="panel">
            <p className="eyebrow">Step 01 — Your photo</p>
            <h1>Upload your photograph</h1>
            <p className="muted">
              A clear, front-facing photo works best. JPEG, PNG, or WebP.
            </p>
            <button className="primary" onClick={() => personInput.current.click()}>
              Choose photo
            </button>
            <input
              ref={personInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={onPersonChange}
            />
            {!configured && (
              <p className="notice">
                Try-on backend is not configured (VITE_TRYON_API_URL missing).
              </p>
            )}
            {error && <p className="error">{error}</p>}
          </section>
        )}

        {step === 'garment' && (
          <section className="panel">
            <p className="eyebrow">Step 02 — Choose a garment</p>
            <h1>Pick a piece to try on</h1>
            {personPreview && (
              <div className="person-chip">
                <img src={personPreview} alt="Your upload" />
                <span>Your photo</span>
              </div>
            )}
            <div className="grid">
              {GARMENTS.map((g) => (
                <button
                  key={g.id}
                  className={`card ${garment?.id === g.id ? 'selected' : ''}`}
                  onClick={() => setGarment({ ...g, preview: g.image })}
                >
                  <img src={g.image} alt={g.name} loading="lazy" />
                  <span>{g.name}</span>
                </button>
              ))}
              <button className="card upload-card" onClick={() => garmentInput.current.click()}>
                <span>+ Upload garment</span>
              </button>
            </div>
            <input
              ref={garmentInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={onGarmentUpload}
            />
            {garment?.preview && (
              <div className="selected-bar">
                <img src={garment.preview} alt="Selected garment" />
                <span>{garment.name || 'Custom garment'}</span>
              </div>
            )}
            <div className="actions">
              <button className="ghost" onClick={reset}>Back</button>
              <button className="primary" disabled={!garment || !configured} onClick={run}>
                Try it on
              </button>
            </div>
            {error && <p className="error">{error}</p>}
          </section>
        )}

        {step === 'processing' && (
          <section className="panel center">
            <div className="spinner" />
            <h1>Generating your try-on…</h1>
            <p className="muted">
              AI inference can take a minute or more. Please keep this page open.
            </p>
          </section>
        )}

        {step === 'result' && resultUrl && (
          <section className="panel">
            <p className="eyebrow">Step 03 — Result</p>
            <h1>Your virtual try-on</h1>
            <div className="result">
              <figure>
                <img src={personPreview} alt="Original photo" />
                <figcaption>Original</figcaption>
              </figure>
              <figure>
                <img src={resultUrl} alt="AI generated try-on" />
                <figcaption>AI generated</figcaption>
              </figure>
            </div>
            <div className="actions">
              <button className="primary" onClick={download}>Download result</button>
              <button className="ghost" onClick={reset}>Try another</button>
            </div>
          </section>
        )}

        {step === 'error' && (
          <section className="panel center">
            <h1>Something went wrong</h1>
            <p className="error">{error}</p>
            <p className="muted">Your photos are still here — you can retry.</p>
            <div className="actions">
              <button className="primary" onClick={run}>Retry</button>
              <button className="ghost" onClick={() => setStep('garment')}>Back</button>
            </div>
          </section>
        )}
      </main>

      <footer className="footer">La Façon — AI virtual try-on</footer>
    </div>
  )
}

export default App
