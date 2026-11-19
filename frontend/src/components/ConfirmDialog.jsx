
import { AlertTriangle } from 'lucide-react'

function ConfirmDialog({
  isOpen,
  title = 'Are you sure?',
  message = 'Please confirm this action.',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  loading = false,
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

      <div className="bg-white w-full max-w-md rounded-2xl shadow-xl p-6">

        <div className="flex items-center gap-3 mb-4">
          <div className="bg-amber-100 text-amber-600 p-3 rounded-full">
            <AlertTriangle size={24} />
          </div>

          <h2 className="text-xl font-bold text-gray-800">
            {title}
          </h2>
        </div>

        <p className="text-gray-600 mb-6">
          {message}
        </p>

        <div className="flex justify-end gap-3">

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-5 py-2.5 border rounded-lg hover:bg-gray-100 disabled:opacity-50"
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Please wait...' : confirmText}
          </button>

        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
