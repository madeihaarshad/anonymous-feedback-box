import React, { useState, useRef } from 'react'
import { supabase } from '../lib/supabaseClient'

// Categories
const categories = [
  { value: 'product_quality', label: 'Product Quality', description: 'Issues about materials and craftsmanship', allowsImage: true },
  { value: 'shipping_delivery', label: 'Shipping & Delivery', description: 'Delivery speed and packaging', allowsImage: false },
  { value: 'customer_service', label: 'Customer Service', description: 'Support and query resolution', allowsImage: false },
  { value: 'payment_billing', label: 'Payment & Billing', description: 'Checkout and payment methods', allowsImage: false },
  { value: 'website_app', label: 'Website & App', description: 'Navigation and technical issues', allowsImage: false },
  { value: 'suggestion', label: 'Suggestion', description: 'Ideas for new features', allowsImage: false }
]

// Ratings
const ratings = [
  { value: 5, label: 'Excellent', color: 'bg-green-500' },
  { value: 4, label: 'Good', color: 'bg-blue-500' },
  { value: 3, label: 'Average', color: 'bg-yellow-500' },
  { value: 2, label: 'Poor', color: 'bg-orange-500' },
  { value: 1, label: 'Terrible', color: 'bg-red-500' }
]

export default function FeedbackForm() {
  const [currentStep, setCurrentStep] = useState(1)
  const [message, setMessage] = useState('')
  const [category, setCategory] = useState(categories[0].value)
  const [rating, setRating] = useState(null)
  const [productName, setProductName] = useState('')
  const [orderId, setOrderId] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [charCount, setCharCount] = useState(0)
  const [showOptional, setShowOptional] = useState(false)
  const fileInputRef = useRef(null)

  const handleMessageChange = (e) => {
    const text = e.target.value
    if (text.length <= 1000) {
      setMessage(text)
      setCharCount(text.length)
      setError('')
    }
  }

  const currentCategory = categories.find(c => c.value === category)
  const showImageUpload = currentCategory?.allowsImage || false

  const handleCategoryChange = (newCategory) => {
    setCategory(newCategory)
    const newCat = categories.find(c => c.value === newCategory)
    if (!newCat?.allowsImage) {
      removeImage()
    }
  }

  const handleImageUpload = async (file) => {
    if (!file) return null
    
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      setError('Please upload JPEG, PNG, or WEBP images only')
      return null
    }
    
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size should be less than 5MB')
      return null
    }
    
    setUploading(true)
    
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `product-images/${fileName}`
      
      const { error: uploadError } = await supabase.storage
        .from('feedback-images')
        .upload(filePath, file)
      
      if (uploadError) throw uploadError
      
      const { data: { publicUrl } } = supabase.storage
        .from('feedback-images')
        .getPublicUrl(filePath)
      
      return publicUrl
    } catch (err) {
      console.error('Upload error:', err)
      setError('Failed to upload image. Please try again.')
      return null
    } finally {
      setUploading(false)
    }
  }

  const handleImageSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      setImageFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result)
      }
      reader.readAsDataURL(file)
      setError('')
    }
  }

  const removeImage = () => {
    setImageFile(null)
    setImagePreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!message.trim()) {
      setError('Please write your feedback before submitting')
      return
    }

    if (message.length < 10) {
      setError('Please provide more details (at least 10 characters)')
      return
    }

    if (category === 'product_quality' && !imageFile && !imagePreview) {
      setError('Please upload a photo of the product for quality feedback')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      let imageUrl = null
      if (category === 'product_quality' && imageFile) {
        imageUrl = await handleImageUpload(imageFile)
        if (!imageUrl && imageFile) {
          throw new Error('Image upload failed')
        }
      }
      
      const selectedCategory = categories.find(c => c.value === category)
      
      const { error: submitError } = await supabase
        .from('feedback')
        .insert([{ 
          message: message.trim(), 
          category: selectedCategory.label,
          rating: rating,
          product_name: productName || null,
          order_id: orderId || null,
          image_url: imageUrl
        }])

      if (submitError) throw submitError

      setSubmitted(true)
      // Reset all fields
      setMessage('')
      setCharCount(0)
      setCategory(categories[0].value)
      setRating(null)
      setProductName('')
      setOrderId('')
      removeImage()
      setCurrentStep(1)
      setShowOptional(false)
      
      setTimeout(() => setSubmitted(false), 3000)
    } catch (err) {
      console.error('Submit error:', err)
      setError('Failed to submit feedback. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const nextStep = () => {
    if (currentStep === 1 && !message.trim()) {
      setError('Please enter your feedback message')
      return
    }
    if (currentStep === 1 && message.length < 10) {
      setError('Message must be at least 10 characters')
      return
    }
    setError('')
    setCurrentStep(currentStep + 1)
  }

  const prevStep = () => {
    setCurrentStep(currentStep - 1)
    setError('')
  }

  if (submitted) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 text-center">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h2>
          <p className="text-gray-600 mb-6">Your feedback has been submitted successfully.</p>
          <button 
            onClick={() => setSubmitted(false)} 
            className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
          >
            Submit Another
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12">
      <div className="max-w-6xl mx-auto px-4">
        
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex justify-center items-center gap-4">
            <div className={`flex items-center ${currentStep >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                currentStep >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                1
              </div>
              <span className="ml-2 text-sm font-medium">Write</span>
            </div>
            <div className={`w-16 h-0.5 ${currentStep >= 2 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
            <div className={`flex items-center ${currentStep >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                currentStep >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                2
              </div>
              <span className="ml-2 text-sm font-medium">Rate</span>
            </div>
            <div className={`w-16 h-0.5 ${currentStep >= 3 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
            <div className={`flex items-center ${currentStep >= 3 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                currentStep >= 3 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                3
              </div>
              <span className="ml-2 text-sm font-medium">Submit</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Form Section */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="bg-gray-900 px-6 py-4">
              <h2 className="text-white font-semibold text-lg">Share Your Experience</h2>
              <p className="text-gray-400 text-sm">Your feedback helps us improve</p>
            </div>
            
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                
                {/* Step 1: Message */}
                {currentStep === 1 && (
                  <div className="space-y-6 animate-fadeIn">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Your Feedback <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        value={message}
                        onChange={handleMessageChange}
                        placeholder="What happened? What would you like to share?"
                        rows={6}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                        autoFocus
                      />
                      <div className="flex justify-between mt-2 text-sm">
                        <span className="text-gray-500">{charCount} / 1000 characters</span>
                        {charCount < 10 && charCount > 0 && (
                          <span className="text-orange-600">{10 - charCount} more characters needed</span>
                        )}
                      </div>
                    </div>
                    
                    <button
                      type="button"
                      onClick={nextStep}
                      className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                      Continue →
                    </button>
                  </div>
                )}

                {/* Step 2: Category & Rating */}
                {currentStep === 2 && (
                  <div className="space-y-6 animate-fadeIn">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        What is this about?
                      </label>
                      <div className="space-y-2">
                        {categories.map(cat => (
                          <button
                            key={cat.value}
                            type="button"
                            onClick={() => handleCategoryChange(cat.value)}
                            className={`w-full text-left p-3 rounded-lg border transition-all ${
                              category === cat.value
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <div className="font-medium text-gray-900">{cat.label}</div>
                            <div className="text-sm text-gray-500">{cat.description}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Rate your experience
                      </label>
                      <div className="flex gap-2">
                        {ratings.map(rate => (
                          <button
                            key={rate.value}
                            type="button"
                            onClick={() => setRating(rate.value)}
                            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                              rating === rate.value
                                ? `${rate.color} text-white`
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                          >
                            {rate.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Image Upload for Product Quality */}
                    {showImageUpload && (
                      <div className="animate-fadeIn">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Product Photo <span className="text-red-500">*</span>
                        </label>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                          {!imagePreview ? (
                            <>
                              <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <p className="text-gray-600 text-sm mb-2">Click to upload product photo</p>
                              <p className="text-gray-400 text-xs">JPEG, PNG, WEBP (Max 5MB)</p>
                              <button
                                type="button"
                                onClick={() => fileInputRef.current.click()}
                                className="mt-3 px-4 py-2 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-800 transition-colors"
                              >
                                Choose Image
                              </button>
                            </>
                          ) : (
                            <div className="relative inline-block">
                              <img src={imagePreview} alt="Preview" className="max-h-48 rounded-lg" />
                              <button
                                type="button"
                                onClick={removeImage}
                                className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          )}
                          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/jpg,image/webp" onChange={handleImageSelect} className="hidden" />
                        </div>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={prevStep}
                        className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={nextStep}
                        className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                      >
                        Continue →
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 3: Optional Info & Submit */}
                {currentStep === 3 && (
                  <div className="space-y-6 animate-fadeIn">
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowOptional(!showOptional)}
                        className="w-full flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <span className="font-medium text-gray-700">Optional Information</span>
                        <svg className={`w-5 h-5 text-gray-500 transform transition-transform ${showOptional ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      
                      {showOptional && (
                        <div className="mt-4 space-y-4 animate-fadeIn">
                          <input
                            type="text"
                            value={productName}
                            onChange={(e) => setProductName(e.target.value)}
                            placeholder="Product name (optional)"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                          <input
                            type="text"
                            value={orderId}
                            onChange={(e) => setOrderId(e.target.value)}
                            placeholder="Order ID (optional)"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                      )}
                    </div>

                    {error && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <p className="text-red-700 text-sm">{error}</p>
                      </div>
                    )}

                    {uploading && (
                      <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
                        <p className="text-gray-500 text-sm mt-2">Uploading image...</p>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={prevStep}
                        className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                      >
                        ← Back
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50"
                      >
                        {submitting ? 'Submitting...' : '✓ Submit Feedback'}
                      </button>
                    </div>
                  </div>
                )}

              </form>
            </div>
          </div>

          {/* Preview Section */}
          <div className="hidden lg:block">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 text-white sticky top-8">
              <h3 className="text-lg font-semibold mb-4">Live Preview</h3>
              
              <div className="space-y-4">
                {/* Preview Card */}
                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      {category && (
                        <span className="inline-block px-2 py-1 bg-white/20 rounded text-xs">
                          {categories.find(c => c.value === category)?.label}
                        </span>
                      )}
                      {rating && (
                        <span className="inline-block ml-2 px-2 py-1 bg-yellow-500/30 rounded text-xs">
                          {ratings.find(r => r.value === rating)?.label}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <p className="text-gray-200 text-sm mb-3">
                    {message || 'Your message will appear here...'}
                  </p>
                  
                  {imagePreview && (
                    <img src={imagePreview} alt="Preview" className="mt-2 max-h-32 rounded-lg" />
                  )}
                  
                  <div className="text-xs text-gray-400 mt-3">
                    Anonymous • Just now
                  </div>
                </div>

                {/* Tips */}
                <div className="mt-6 p-4 bg-white/5 rounded-xl">
                  <h4 className="text-sm font-semibold mb-2">Tips for great feedback:</h4>
                  <ul className="text-xs text-gray-300 space-y-1">
                    <li>• Be specific about what happened</li>
                    <li>• Include relevant details</li>
                    <li>• Suggest how to improve</li>
                    <li>• Add photos for product issues</li>
                  </ul>
                </div>

                {/* Anonymous Guarantee */}
                <div className="p-4 bg-green-500/10 rounded-xl border border-green-500/20">
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <p className="text-sm text-green-300">100% Anonymous • No personal data collected</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}