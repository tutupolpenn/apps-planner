import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './app/AuthProvider.jsx'
import { AppRoutes } from './app/router.jsx'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
