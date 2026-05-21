import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import FeedbackItem from './FeedbackItem'
import { 
  LayoutDashboard, 
  MessageSquare, 
  Star, 
  CheckCircle, 
  Clock, 
  Search, 
  Filter, 
  Download, 
  RefreshCw,
  TrendingUp,
  Users,
  Package,
  ChevronDown,
  Menu,
  X,
  LogOut
} from 'lucide-react'

const categories = ['All', 'Product Quality', 'Shipping & Delivery', 'Customer Service', 'Payment & Billing', 'Website & App', 'Suggestion']

export default function AdminDashboard({ session }) {
  const [feedback, setFeedback] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterCategory, setFilterCategory] = useState('All')
  const [filterReviewed, setFilterReviewed] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('feedback')
  const [stats, setStats] = useState({ 
    total: 0, 
    reviewed: 0, 
    pending: 0, 
    avgRating: 0,
    thisWeek: 0,
    byCategory: {}
  })

  useEffect(() => {
    fetchFeedback()
    setupRealtimeSubscription()
    return () => {
      const channel = supabase.channel('feedback_changes')
      channel.unsubscribe()
    }
  }, [])

  const fetchFeedback = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('feedback')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      
      setFeedback(data || [])
      updateStats(data || [])
    } catch (error) {
      console.error('Error fetching feedback:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateStats = (data) => {
    const reviewed = data.filter(item => item.is_reviewed).length
    const totalRatings = data.filter(item => item.rating).length
    const sumRatings = data.reduce((sum, item) => sum + (item.rating || 0), 0)
    
    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
    const thisWeek = data.filter(item => new Date(item.created_at) > oneWeekAgo).length
    
    const byCategory = {}
    data.forEach(item => {
      const cat = item.category
      byCategory[cat] = (byCategory[cat] || 0) + 1
    })
    
    setStats({
      total: data.length,
      reviewed: reviewed,
      pending: data.length - reviewed,
      avgRating: totalRatings > 0 ? (sumRatings / totalRatings).toFixed(1) : 0,
      thisWeek: thisWeek,
      byCategory: byCategory
    })
  }

  const setupRealtimeSubscription = () => {
    const subscription = supabase
      .channel('feedback_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'feedback' }, () => {
        fetchFeedback()
      })
      .subscribe()

    return () => subscription.unsubscribe()
  }

  const exportToCSV = () => {
    const headers = ['ID', 'Message', 'Category', 'Rating', 'Product Name', 'Order ID', 'Has Image', 'Reviewed', 'Created At']
    const csvData = filteredFeedback.map(item => [
      item.id,
      `"${item.message.replace(/"/g, '""')}"`,
      item.category,
      item.rating || 'N/A',
      item.product_name || 'N/A',
      item.order_id || 'N/A',
      item.image_url ? 'Yes' : 'No',
      item.is_reviewed ? 'Yes' : 'No',
      new Date(item.created_at).toLocaleString()
    ])
    
    const csvContent = [headers, ...csvData].map(row => row.join(',')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `feedback-export-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const getFilteredFeedback = () => {
    let filtered = [...feedback]

    if (filterCategory !== 'All') {
      filtered = filtered.filter(item => item.category === filterCategory)
    }

    if (filterReviewed === 'reviewed') {
      filtered = filtered.filter(item => item.is_reviewed === true)
    } else if (filterReviewed === 'pending') {
      filtered = filtered.filter(item => item.is_reviewed === false)
    }

    if (searchTerm) {
      filtered = filtered.filter(item => 
        item.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.product_name && item.product_name.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    }

    return filtered
  }

  const filteredFeedback = getFilteredFeedback()
  const displayedFeedback = activeTab === 'pending' 
    ? filteredFeedback.filter(f => !f.is_reviewed)
    : activeTab === 'reviewed'
    ? filteredFeedback.filter(f => f.is_reviewed)
    : filteredFeedback

  const navItems = [
    { id: 'feedback', label: 'All Feedback', icon: MessageSquare, count: stats.total },
    { id: 'pending', label: 'Pending', icon: Clock, count: stats.pending },
    { id: 'reviewed', label: 'Reviewed', icon: CheckCircle, count: stats.reviewed },
  ]

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  const Sidebar = () => (
    <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex flex-col h-full">
        <div className="p-5 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold text-gray-900">FeedbackBox</h1>
              <p className="text-xs text-gray-500 mt-0.5">Admin Dashboard</p>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        <div className="p-4 mx-3 mt-4 bg-gray-50 rounded-lg">
          <p className="text-xs text-gray-500">Signed in as</p>
          <p className="text-sm font-medium text-gray-900 truncate">{session.user.email}</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors ${
                  isActive 
                    ? 'bg-gray-900 text-white' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-gray-500'}`} />
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
                {item.count !== undefined && (
                  <span className={`text-xs ${isActive ? 'text-gray-300' : 'text-gray-500'}`}>
                    {item.count}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="p-4 border-t border-gray-200">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-gray-900 border-t-transparent"></div>
          <p className="text-gray-600 mt-3 text-sm">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Header */}
      <div className="lg:hidden bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 py-3">
          <button onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5 text-gray-700" />
          </button>
          <h1 className="font-semibold text-gray-900">Dashboard</h1>
          <div className="w-5"></div>
        </div>
      </div>

      <div className="flex">
        <Sidebar />

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          <div className="p-6 lg:p-8">
            
            {/* Page Header */}
            <div className="mb-8">
              <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
              <p className="text-gray-500 text-sm mt-1">Manage and monitor customer feedback</p>
            </div>

            {/* Simple Stats Grid - 4 cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Total</p>
                <p className="text-2xl font-semibold text-gray-900 mt-1">{stats.total}</p>
                <p className="text-xs text-gray-400 mt-1">All feedback</p>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Rating</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <p className="text-2xl font-semibold text-gray-900">{stats.avgRating}</p>
                  <p className="text-sm text-gray-500">/5</p>
                </div>
                <p className="text-xs text-gray-400 mt-1">Average score</p>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Pending</p>
                <p className="text-2xl font-semibold text-orange-600 mt-1">{stats.pending}</p>
                <p className="text-xs text-gray-400 mt-1">Need review</p>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Reviewed</p>
                <p className="text-2xl font-semibold text-green-600 mt-1">{stats.reviewed}</p>
                <p className="text-xs text-gray-400 mt-1">Completed</p>
              </div>
            </div>

            {/* Secondary Stats - Simple Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-white rounded-lg border border-gray-200 p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">This Week</p>
                  <p className="text-xl font-semibold text-gray-900">+{stats.thisWeek}</p>
                </div>
                <TrendingUp className="w-5 h-5 text-gray-400" />
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">Categories</p>
                  <p className="text-xl font-semibold text-gray-900">{Object.keys(stats.byCategory).length}</p>
                </div>
                <Package className="w-5 h-5 text-gray-400" />
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">Response Rate</p>
                  <p className="text-xl font-semibold text-gray-900">
                    {Math.round((stats.reviewed / stats.total) * 100 || 0)}%
                  </p>
                </div>
                <CheckCircle className="w-5 h-5 text-gray-400" />
              </div>
            </div>

            {/* Category Distribution - Simple */}
            <div className="bg-white rounded-lg border border-gray-200 p-5 mb-8">
              <h2 className="text-sm font-medium text-gray-900 mb-4">Feedback by Category</h2>
              <div className="flex flex-wrap gap-3">
                {Object.entries(stats.byCategory).slice(0, 6).map(([category, count]) => (
                  <div key={category} className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-full">
                    <span className="text-xs text-gray-600">{category.substring(0, 20)}</span>
                    <span className="text-sm font-semibold text-gray-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
              <div className="flex flex-wrap gap-3">
                <div className="flex-1 min-w-[200px]">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search feedback..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 focus:border-gray-400"
                    />
                  </div>
                </div>
                
                <div className="w-40">
                  <select 
                    value={filterCategory} 
                    onChange={(e) => setFilterCategory(e.target.value)} 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 focus:border-gray-400 bg-white"
                  >
                    {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>

                <div className="w-36">
                  <select 
                    value={filterReviewed} 
                    onChange={(e) => setFilterReviewed(e.target.value)} 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 focus:border-gray-400 bg-white"
                  >
                    <option value="all">All Status</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={exportToCSV}
                    className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm flex items-center gap-1"
                  >
                    <Download className="w-4 h-4" />
                    Export
                  </button>
                  <button
                    onClick={fetchFeedback}
                    className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm flex items-center gap-1"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Refresh
                  </button>
                </div>
              </div>
            </div>

            {/* Feedback List Header */}
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-medium text-gray-900">
                {activeTab === 'pending' ? 'Pending Feedback' : activeTab === 'reviewed' ? 'Reviewed Feedback' : 'All Feedback'}
                <span className="ml-2 text-sm text-gray-500">({displayedFeedback.length})</span>
              </h2>
            </div>

            {/* Feedback List */}
            {displayedFeedback.length === 0 ? (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No feedback found</p>
                <p className="text-gray-400 text-sm mt-1">Try adjusting your filters</p>
              </div>
            ) : (
              <div className="space-y-3">
                {displayedFeedback.map(item => (
                  <FeedbackItem 
                    key={item.id} 
                    feedback={item} 
                    onToggleReviewed={handleToggleReviewed} 
                    onDelete={handleDelete} 
                  />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )

  async function handleToggleReviewed(id, currentStatus) {
    try {
      const { error } = await supabase
        .from('feedback')
        .update({ is_reviewed: !currentStatus })
        .eq('id', id)
      if (error) throw error
    } catch (error) {
      console.error('Error updating feedback:', error)
    }
  }

  async function handleDelete(id) {
    if (window.confirm('Are you sure you want to permanently delete this feedback?')) {
      try {
        const { error } = await supabase.from('feedback').delete().eq('id', id)
        if (error) throw error
      } catch (error) {
        console.error('Error deleting feedback:', error)
      }
    }
  }
}