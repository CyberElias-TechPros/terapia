import RequireProfile from '../../../components/Guard'
import Progress from '../../../views/Progress'

export default function Page() {
  return (
    <RequireProfile requireOnboarding>
      <Progress />
    </RequireProfile>
  )
}
