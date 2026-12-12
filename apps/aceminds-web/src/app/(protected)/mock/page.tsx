import RequireProfile from '../../../components/Guard'
import MockExam from '../../../views/MockExam'

export default function Page() {
  return (
    <RequireProfile requireOnboarding>
      <MockExam />
    </RequireProfile>
  )
}
