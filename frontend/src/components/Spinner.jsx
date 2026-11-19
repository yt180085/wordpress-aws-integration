
import { LoaderCircle } from 'lucide-react'

function Spinner({ message = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? 'min-h-screen w-full' : 'py-8'
      }`}
    >
      <LoaderCircle
        size={36}
        className="animate-spin text-blue-600"
      />

      <p className="text-sm text-gray-600">{message}</p>
    </div>
  )
}

export default Spinner
