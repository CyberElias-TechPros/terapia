import RequireProfile from '../../../components/Guard'
import Mistakes from '../../../views/Mistakes'

export default function Page() {
  return (
    <RequireProfile requireOnboarding>
      <Mistakes />
    </RequireProfile>
  )
}
