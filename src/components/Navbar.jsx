import React from 'react'
import { LogOut, Lock, Shield } from 'lucide-react'

export default function Navbar({ session, onSignOut, onShowLogin }) {
  return (
    <nav className="glass-effect sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 max-w-6xl">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">
                Anonymous Feedback Box
              </h1>
              <p className="text-gray-400 text-sm">Share your thoughts without fear</p>
            </div>
          </div>
          
          {session ? (
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-white text-sm font-medium">Admin</p>
                <p className="text-gray-400 text-xs">{session.user.email}</p>
              </div>
              <button
                onClick={onSignOut}
                className="flex items-center gap-2 px-4 py-2 bg-red-500/20 text-red-300 rounded-lg hover:bg-red-500/30 transition-all duration-200"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={onShowLogin}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500/20 text-blue-300 rounded-lg hover:bg-blue-500/30 transition-all duration-200"
            >
              <Lock className="w-4 h-4" />
              Admin Login
            </button>
          )}
        </div>
      </div>
    </nav>
  )
}