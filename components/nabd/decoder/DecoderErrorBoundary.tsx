"use client"

import { Component, ReactNode } from "react"

interface DecoderErrorBoundaryProps {
  children: ReactNode
}

interface DecoderErrorBoundaryState {
  hasError: boolean
}

export default class DecoderErrorBoundary extends Component<
  DecoderErrorBoundaryProps,
  DecoderErrorBoundaryState
> {
  constructor(props: DecoderErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): DecoderErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    console.error("[SystemDecoder] Render error:", error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-4 my-6 rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5">
          <h2 className="text-sm sm:text-base font-bold text-red-700">
            Decoder temporarily unavailable
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-red-600 leading-relaxed">
            There was a rendering issue in the System Decoder. Please refresh the page and try
            again.
          </p>
        </div>
      )
    }

    return this.props.children
  }
}
