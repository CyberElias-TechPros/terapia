import RequireProfile from '../../../components/Guard'
import Dashboard from '../../../views/Dashboard'

export default function Page() {
  return (
    <RequireProfile requireOnboarding>
      <Dashboard />
    </RequireProfile>
  )
}
