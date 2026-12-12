import RequireProfile from '../../../components/Guard'
import Settings from '../../../views/Settings'

export default function Page() {
  return (
    <RequireProfile>
      <Settings />
    </RequireProfile>
  )
}
