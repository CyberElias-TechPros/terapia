import RequireProfile from '../../../components/Guard'
import Onboarding from '../../../views/Onboarding'

export default function Page() {
  return (
    <RequireProfile>
      <Onboarding />
    </RequireProfile>
  )
}
