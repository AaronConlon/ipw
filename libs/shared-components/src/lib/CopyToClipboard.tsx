import { useState, useCallback } from 'react'

interface CopyToClipboardProps {
  text: string
  onCopyStart?: () => void
  onCopySuccess?: () => void
  onCopyError?: (error: Error) => void
  className?: string
  size?: number
  successDuration?: number
}

export function CopyToClipboard({
  text,
  onCopyStart,
  onCopySuccess,
  onCopyError,
  className = '',
  size = 16,
  successDuration = 2000
}: CopyToClipboardProps) {
  const [isSuccess, setIsSuccess] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      onCopyStart?.()
      if (navigator?.clipboard) {
        await navigator.clipboard.writeText(text)
      } else {
        // Fallback for older browsers
        const textArea = document.createElement('textarea')
        textArea.value = text
        document.body.appendChild(textArea)
        textArea.select()
        document.execCommand('copy')
        document.body.removeChild(textArea)
      }
      setIsSuccess(true)
      onCopySuccess?.()
      
      setTimeout(() => {
        setIsSuccess(false)
      }, successDuration)
    } catch (error) {
      onCopyError?.(error as Error)
    }
  }, [text, onCopyStart, onCopySuccess, onCopyError, successDuration])

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center justify-center transition-all duration-200 hover:opacity-70 ${className}`}
      style={{ width: size, height: size }}
      aria-label="复制到剪贴板"
    >
      {isSuccess ? (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-green-500 animate-in zoom-in duration-200"
        >
          <polyline points="20,6 9,17 4,12" />
        </svg>
      ) : (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-gray-500"
        >
          <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
        </svg>
      )}
    </button>
  )
}