import RequireProfile from '../../../components/Guard'
import Upgrade from '../../../views/Upgrade'

export default function Page() {
  return (
    <RequireProfile>
      <Upgrade />
    </RequireProfile>
  )
}
