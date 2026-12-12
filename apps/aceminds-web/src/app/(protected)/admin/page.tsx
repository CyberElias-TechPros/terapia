import RequireProfile from '../../../components/Guard'
import Admin from '../../../views/Admin'

export default function Page() {
  return (
    <RequireProfile>
      <Admin />
    </RequireProfile>
  )
}
