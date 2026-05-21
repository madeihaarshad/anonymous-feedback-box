import React, { useState } from 'react'
import { CheckCircle, Circle, Trash2, Eye, Star, Package, Calendar, User, Image } from 'lucide-react'

export default function FeedbackItem({ feedback, onToggleReviewed, onDelete }) {
  const [showFullImage, setShowFullImage] = useState(false)

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now - date)
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    return date.toLocaleDateString()
  }

  const getRatingStars = (rating) => {
    if (!rating) return null
    return '★'.repeat(rating) + '☆'.repeat(5 - rating)
  }

  const getCategoryColor = (category) => {
    const colors = {
      'Product Quality': 'bg-gray-100 text-gray-700',
      'Shipping & Delivery': 'bg-gray-100 text-gray-700',
      'Customer Service': 'bg-gray-100 text-gray-700',
      'Payment & Billing': 'bg-gray-100 text-gray-700',
      'Website & App': 'bg-gray-100 text-gray-700',
      'Suggestion': 'bg-gray-100 text-gray-700'
    }
    return colors[category] || 'bg-gray-100 text-gray-700'
  }

  return (
    <div className={`bg-white rounded-lg border ${!feedback.is_reviewed ? 'border-l-4 border-l-gray-700' : 'border-gray-200'}`}>
      <div className="p-5">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-start gap-3 mb-3">
          <div className="flex flex-wrap gap-2">
            <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(feedback.category)}`}>
              {feedback.category}
            </span>
            {feedback.rating && (
              <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-700 flex items-center gap-1">
                <Star className="w-3 h-3" />
                {getRatingStars(feedback.rating)}
              </span>
            )}
            <span className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${
              feedback.is_reviewed
                ? 'bg-gray-100 text-gray-700'
                : 'bg-gray-100 text-gray-700'
            }`}>
              {feedback.is_reviewed ? <CheckCircle className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
              {feedback.is_reviewed ? 'Reviewed' : 'Pending'}
            </span>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => onToggleReviewed(feedback.id, feedback.is_reviewed)}
              className={`px-3 py-1 rounded text-xs transition-colors ${
                feedback.is_reviewed
                  ? 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                  : 'bg-gray-900 text-white hover:bg-gray-800'
              }`}
            >
              {feedback.is_reviewed ? 'Mark Pending' : 'Mark Reviewed'}
            </button>
            <button
              onClick={() => onDelete(feedback.id)}
              className="px-3 py-1 border border-red-200 text-red-600 rounded text-xs hover:bg-red-50 transition-colors flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              Delete
            </button>
          </div>
        </div>

        {/* Product Info */}
        {(feedback.product_name || feedback.order_id) && (
          <div className="mb-3 p-3 bg-gray-50 rounded">
            <div className="flex flex-wrap gap-4 text-sm">
              {feedback.product_name && (
                <div className="flex items-center gap-2">
                  <Package className="w-3.5 h-3.5 text-gray-500" />
                  <span className="text-gray-700 text-sm">{feedback.product_name}</span>
                </div>
              )}
              {feedback.order_id && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 text-sm">Order:</span>
                  <span className="text-gray-700 text-sm font-mono">{feedback.order_id}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Message */}
        <p className="text-gray-800 mb-3 leading-relaxed text-sm">{feedback.message}</p>

        {/* Image */}
        {feedback.image_url && (
          <div className="mb-3">
            <button onClick={() => setShowFullImage(true)} className="group relative inline-block">
              <img 
                src={feedback.image_url} 
                alt="Product feedback" 
                className="max-h-32 rounded border border-gray-200 cursor-pointer hover:opacity-90 transition-opacity"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all rounded">
                <Eye className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </button>
            
            {showFullImage && (
              <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4" onClick={() => setShowFullImage(false)}>
                <div className="relative max-w-4xl max-h-full">
                  <img src={feedback.image_url} alt="Full size" className="max-w-full max-h-full object-contain rounded" />
                  <button className="absolute top-4 right-4 w-8 h-8 bg-white rounded-full flex items-center justify-center text-gray-700 hover:bg-gray-100">
                    ✕
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 pt-3 border-t border-gray-100">
          <div className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(feedback.created_at)}
          </div>
          <div className="flex items-center gap-1">
            <User className="w-3 h-3" />
            Anonymous
          </div>
          {feedback.image_url && (
            <div className="flex items-center gap-1">
              <Image className="w-3 h-3" />
              Has image
            </div>
          )}
          <div className="flex items-center gap-1">
            <span>ID: #{feedback.id}</span>
          </div>
        </div>
      </div>
    </div>
  )
}