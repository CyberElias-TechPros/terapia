import RequireProfile from '../../../components/Guard'
import Practice from '../../../views/Practice'

export default function Page() {
  return (
    <RequireProfile requireOnboarding>
      <Practice />
    </RequireProfile>
  )
}
