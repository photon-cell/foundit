import { ArrowLeft, ArrowRight, CalendarDays, Check, ImagePlus, MapPin, ShieldCheck, Upload, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useToast } from '../hooks/useToast.js'
import { categories } from '../data/items.js'
import { useItems } from '../hooks/useItems.js'

const LocationMap = lazy(() => import('../components/LocationMap.jsx'))

const reportTemplates = [
  {
    id: 'wallet',
    label: 'Wallet / ID',
    category: 'Documents',
    title: 'Wallet or ID card',
    titlePlaceholder: 'e.g. Brown leather wallet',
    colorPlaceholder: 'e.g. Brown with a silver clasp',
    descriptionPlaceholder: 'Mention material, a distinctive mark, and where it was last seen. Never list an ID or card number.',
    brandPlaceholder: 'e.g. Fossil',
  },
  {
    id: 'keys',
    label: 'Keys',
    category: 'Accessories',
    title: 'Set of keys',
    titlePlaceholder: 'e.g. Three keys on a red keyring',
    colorPlaceholder: 'Describe the keyring or tag',
    descriptionPlaceholder: 'Describe the keyring, number of keys, and approximate location. Keep any identifying key tag details private.',
    brandPlaceholder: 'Optional',
  },
  {
    id: 'phone',
    label: 'Phone / Tech',
    category: 'Electronics',
    title: 'Phone or device',
    titlePlaceholder: 'e.g. Black smartphone in a clear case',
    colorPlaceholder: 'Include the case color',
    descriptionPlaceholder: 'Include the case, visible marks, or accessories. Do not include passcodes, serial numbers, or account details.',
    brandPlaceholder: 'e.g. Apple',
  },
  {
    id: 'backpack',
    label: 'Backpack',
    category: 'Bags & luggage',
    title: 'Backpack',
    titlePlaceholder: 'e.g. Green canvas backpack',
    colorPlaceholder: 'e.g. Green with orange straps',
    descriptionPlaceholder: 'Describe the shape, material, patches, or other visible features. Keep contents private for verification.',
    brandPlaceholder: 'e.g. Osprey',
  },
  {
    id: 'pet',
    label: 'Pet',
    category: 'Pets',
    title: 'Missing or found pet',
    titlePlaceholder: 'e.g. Small gray tabby cat',
    colorPlaceholder: 'Describe coat color and markings',
    descriptionPlaceholder: 'Include size, coat markings, collar, and last-seen area. Avoid posting a full home address or private contact details.',
    brandPlaceholder: 'Optional',
  },
]

function getLocalDateValue() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function ReportForm({ editId }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const toast = useToast()
  const { items, myItems, loading, error, refreshItems, addItem, updateItem } = useItems()
  const editItem = items.find((item) => item.id === editId)
  const canEdit = editItem && myItems.some((item) => item.id === editId)
  const requestedStatus = searchParams.get('status')
  const initialStatus = editItem?.status || (requestedStatus === 'found' ? 'found' : 'lost')
  const [status, setStatus] = useState(initialStatus)
  const [titleOverride, setTitleOverride] = useState(null)
  const [categoryOverride, setCategoryOverride] = useState(null)
  const [categoryTouched, setCategoryTouched] = useState(false)
  const [activeTemplate, setActiveTemplate] = useState('')
  const [imageError, setImageError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submittedId, setSubmittedId] = useState('')
  const [previewUrl, setPreviewUrl] = useState(editItem?.image || '')
  const [imageFile, setImageFile] = useState(null)
  const [imageRemoved, setImageRemoved] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const lastTemplateCategoryRef = useRef('')
  const [coordinates, setCoordinates] = useState({
    latitude: editItem?.latitude ?? null,
    longitude: editItem?.longitude ?? null,
  })
  const [mapPickerOpen, setMapPickerOpen] = useState(
    editItem?.latitude != null && editItem?.longitude != null,
  )
  const today = getLocalDateValue()
  const title = titleOverride ?? editItem?.title ?? ''
  const category = categoryOverride ?? editItem?.category ?? ''
  const selectedTemplate = reportTemplates.find((template) => template.id === activeTemplate)

  useEffect(() => {
    if (previewUrl.startsWith('blob:')) return () => URL.revokeObjectURL(previewUrl)
    return undefined
  }, [previewUrl])

  function handleImageChange(event) {
    const file = event.target.files?.[0] || null
    setImageError('')
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setImageError('Choose a JPG, PNG, or WEBP image.')
      event.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Choose an image smaller than 5 MB.')
      event.target.value = ''
      return
    }
    setImageFile(file)
    setImageRemoved(false)
    setPreviewUrl(URL.createObjectURL(file))
  }

  function applyTemplate(template) {
    if (!title.trim()) setTitleOverride(template.title)
    if (
      (!category || category === lastTemplateCategoryRef.current) &&
      !categoryTouched
    ) {
      setCategoryOverride(template.category)
      lastTemplateCategoryRef.current = template.category
    }
    setActiveTemplate(template.id)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.checkValidity()) {
      const firstInvalidField = form.querySelector(':invalid')
      const fieldLabel = firstInvalidField?.closest('label')?.querySelector('span')?.textContent?.replace('*', '').trim()
      setSubmitError(fieldLabel ? `Please complete the ${fieldLabel} field before publishing.` : 'Please complete all required fields before publishing.')
      firstInvalidField?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      firstInvalidField?.focus({ preventScroll: true })
      return
    }

    const formData = new FormData(form)
    const reportData = {
      title: formData.get('title').trim(),
      category: formData.get('category'),
      color: formData.get('color').trim(),
      description: formData.get('description').trim(),
      brand: formData.get('brand').trim(),
      location: formData.get('location').trim(),
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      date: formData.get('date'),
      status,
    }

    setSubmitting(true)
    setSubmitError('')
    let result
    try {
      result = editItem
        ? await updateItem(editItem.id, reportData, imageFile, imageRemoved)
        : await addItem(reportData, imageFile)
    } catch (submitError) {
      setSubmitError(submitError?.message || 'Unable to save this report. Please try again.')
    } finally {
      setSubmitting(false)
    }
    if (!result) {
      toast.error(editItem ? 'Could not update your report. Please review the error and try again.' : 'Could not publish your report. Please review the error and try again.')
      return
    }
    toast.success(editItem ? 'Your report was updated.' : 'Your report was published.')
    setSubmittedId(editItem ? editItem.id : result)
    setSubmitted(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function startAnotherReport() {
    setSubmitted(false)
    setSubmittedId('')
    setPreviewUrl('')
    setImageFile(null)
    setImageRemoved(false)
    setImageError('')
    setStatus('lost')
    setTitleOverride('')
    setCategoryOverride('')
    setCategoryTouched(false)
    lastTemplateCategoryRef.current = ''
    setActiveTemplate('')
    setFormKey((key) => key + 1)
    navigate('/report')
  }

  if (loading) {
    return <section className="container not-found-state" role="status"><p>Loading your reports…</p></section>
  }

  if (error && editId && !editItem) {
    return (
      <section className="container not-found-state">
        <span className="empty-state-icon">!</span><h1>Your reports couldn’t load</h1>
        <p>{error}</p>
        <button className="button button-primary" onClick={refreshItems} type="button">Try again <ArrowRight size={16} /></button>
      </section>
    )
  }

  if (editId && !canEdit) {
    return (
      <section className="container not-found-state">
        <span className="empty-state-icon">?</span><h1>Report not available to edit</h1>
        <p>This report may have been removed or does not belong to your account.</p>
        <Link className="button button-primary" to="/dashboard">Back to your dashboard <ArrowRight size={16} /></Link>
      </section>
    )
  }

  if (submitted) {
    return (
      <div className="report-page">
        <div className="container report-success-wrap">
          <div className="report-success-card">
            <span className="success-mark"><Check size={28} /></span>
            <span className="eyebrow">That’s a kind thing to do</span>
            <h1>{editItem ? 'Your report is updated.' : 'Your report is published.'}</h1>
            <p>Your report is now available on the FoundIt community board.</p>
            <div className="success-notice"><ShieldCheck size={18} /><span>Your report is public. Keep private identifying details out of its description.</span></div>
            {imageError && <p className="field-error" role="status">{imageError}</p>}
            <div className="success-actions">
              <Link className="button button-primary" to={`/item/${encodeURIComponent(submittedId)}`}>View your report <ArrowRight size={16} /></Link>
              <Link className="button button-outline" to="/dashboard">Go to dashboard</Link>
              <button className="button button-outline" onClick={startAnotherReport} type="button">Create another</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="report-page">
      <div className="container report-container">
        <div className="breadcrumb"><Link to="/">Home</Link><span>/</span><span>{editItem ? 'Edit report' : 'Report an item'}</span></div>
        <div className="report-heading">
          <span className="eyebrow">Help your story find its way</span>
          <h1>{editItem ? 'Update your report.' : 'Let’s get it back.'}</h1>
          <p>Share a few details with the community. The more you remember, the better the chance of a match.</p>
        </div>
        <form className="report-form-layout" key={`${editItem?.id || 'new'}-${formKey}`} onSubmit={handleSubmit}>
          <div className="report-form">
            <section className="form-section">
              <div className="form-section-heading"><span>01</span><div><h2>What happened?</h2><p>Start with the most important part.</p></div></div>
              <div className="report-template-picker">
                <span>Start with a quick template</span>
                <div role="group" aria-label="Report templates">
                  {reportTemplates.map((template) => (
                    <button
                      aria-pressed={activeTemplate === template.id}
                      className={activeTemplate === template.id ? 'is-selected' : ''}
                      key={template.id}
                      onClick={() => applyTemplate(template)}
                      type="button"
                    >
                      {template.label}
                    </button>
                  ))}
                </div>
                <small>Templates choose a category until you edit it and never replace entered details.</small>
              </div>
              <fieldset className="status-selector">
                <legend className="field-label">I want to report a <span>*</span></legend>
                <div className="status-options">
                  <button aria-pressed={status === 'lost'} className={`status-option${status === 'lost' ? ' is-selected lost-selected' : ''}`} onClick={() => setStatus('lost')} type="button"><span className="status-option-icon"><ArrowLeft size={17} /></span><span><strong>Lost item</strong><small>I’m looking for something</small></span>{status === 'lost' && <Check size={17} />}</button>
                  <button aria-pressed={status === 'found'} className={`status-option${status === 'found' ? ' is-selected found-selected' : ''}`} onClick={() => setStatus('found')} type="button"><span className="status-option-icon"><Check size={17} /></span><span><strong>Found item</strong><small>I found something to return</small></span>{status === 'found' && <Check size={17} />}</button>
                </div>
              </fieldset>
              <div className="form-grid">
                <label className="form-field field-span-two"><span>Item name <b>*</b></span><input name="title" onChange={(event) => setTitleOverride(event.target.value)} placeholder={selectedTemplate?.titlePlaceholder || 'e.g. Blue hiking backpack'} required maxLength="80" value={title} /></label>
                <label className="form-field"><span>Category <b>*</b></span><select name="category" onChange={(event) => { setCategoryOverride(event.target.value); setCategoryTouched(true); lastTemplateCategoryRef.current = '' }} required value={category}><option value="" disabled>Select a category</option>{categories.filter((value) => value !== 'All items').map((value) => <option key={value}>{value}</option>)}</select></label>
                <label className="form-field"><span>Color <b>*</b></span><input name="color" placeholder={selectedTemplate?.colorPlaceholder || 'e.g. Navy blue'} required maxLength="40" defaultValue={editItem?.color || ''} /></label>
                <label className="form-field field-span-two"><span>Description <b>*</b></span><textarea name="description" rows="4" placeholder={selectedTemplate?.descriptionPlaceholder || 'Anything that could help someone recognize it — details, marks, or what was inside.'} required minLength="12" maxLength="600" defaultValue={editItem?.description || ''} /><small>Try to include details only the owner would know.</small></label>
                <label className="form-field"><span>Brand <em>Optional</em></span><input name="brand" placeholder={selectedTemplate?.brandPlaceholder || 'e.g. Patagonia'} maxLength="50" defaultValue={editItem?.brand || ''} /></label>
              </div>
            </section>
            <section className="form-section">
              <div className="form-section-heading"><span>02</span><div><h2>Where and when?</h2><p>A rough idea is just fine.</p></div></div>
              <div className="form-grid">
                <label className="form-field field-span-two"><span>Location <b>*</b></span><div className="input-with-icon"><MapPin size={17} /><input name="location" placeholder="Where did you last see it?" required maxLength="100" defaultValue={editItem?.location || ''} /></div></label>
                <div className="field-span-two location-pin-field">
                  <button
                    aria-expanded={mapPickerOpen}
                    className="location-map-toggle"
                    onClick={() => setMapPickerOpen((open) => !open)}
                    type="button"
                  >
                    <MapPin size={16} />
                    <span>{mapPickerOpen ? 'Hide map pin' : 'Pin on map (optional)'}</span>
                    <small>{coordinates.latitude != null && coordinates.longitude != null ? 'Pin selected' : 'Adds an approximate location'}</small>
                  </button>
                  {mapPickerOpen && (
                    <Suspense fallback={<div className="location-map-loading" role="status">Loading map…</div>}>
                      <LocationMap
                        editable
                        latitude={coordinates.latitude}
                        longitude={coordinates.longitude}
                        onChange={setCoordinates}
                      />
                    </Suspense>
                  )}
                </div>
                <label className="form-field field-span-two"><span>{status === 'lost' ? 'Date last seen' : 'Date found'} <b>*</b></span><div className="input-with-icon"><CalendarDays size={17} /><input name="date" type="date" max={today} defaultValue={editItem?.date || today} required /></div></label>
              </div>
            </section>
            <section className="form-section">
              <div className="form-section-heading"><span>03</span><div><h2>Add a photo</h2><p>A clear photo can help the right person recognize it.</p></div></div>
              <label className={`upload-box${previewUrl ? ' has-preview' : ''}`} htmlFor="item-image">
                {previewUrl ? <img className="upload-preview" src={previewUrl} alt="Preview of the selected item" onError={(event) => { event.currentTarget.src = '/item-placeholder.svg' }} /> : <><span className="upload-icon"><ImagePlus size={22} /></span><strong>Choose an image to upload</strong><small>JPG, PNG or WEBP · up to 5 MB · optional</small><span className="upload-browse"><Upload size={14} /> Choose photo</span></>}
                <input accept="image/*" id="item-image" name="image" onChange={handleImageChange} type="file" />
                {previewUrl && <span className="remove-image" aria-hidden="true"><X size={16} /></span>}
              </label>
              {previewUrl && <button className="remove-image-button" onClick={() => { setPreviewUrl(''); setImageFile(null); setImageRemoved(true); document.getElementById('item-image').value = '' }} type="button">Remove photo</button>}
              {imageError && <p className="field-error" role="alert">{imageError}</p>}
            </section>
            {(error || submitError) && <div className="data-message data-error" role="alert"><span>{submitError || error}</span>{error && <button className="button button-outline" onClick={refreshItems} type="button">Reload reports</button>}</div>}
            <div className="form-submit-row"><button className="button button-primary report-submit" disabled={submitting} type="submit">{submitting ? 'Saving…' : editItem ? 'Save changes' : 'Publish report'} <ArrowRight size={17} /></button><span><ShieldCheck size={15} /> Shared with the FoundIt community.</span></div>
          </div>
          <aside className="report-aside">
            <div className="report-aside-card">
              <span className="aside-icon"><ShieldCheck size={20} /></span><h3>Your details are yours.</h3><p>Reports are published on the community board. Avoid including private identifying details.</p>
              <div className="aside-divider" /><strong>Before you post</strong><ul><li><Check size={14} /> Leave out private details</li><li><Check size={14} /> Describe a unique feature</li><li><Check size={14} /> Keep proof of ownership private</li></ul>
            </div>
            <Link className="aside-help-link" to="/browse">Rather look first? <span>Browse reports <ArrowRight size={14} /></span></Link>
          </aside>
        </form>
      </div>
    </div>
  )
}

function ReportPage() {
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')
  return (
    <>
      <title>{editId ? 'Edit report — FoundIt' : 'Report an item — FoundIt'}</title>
      <ReportForm key={`${editId || 'new'}-${searchParams.get('status') || 'lost'}`} editId={editId} />
    </>
  )
}

export default ReportPage
