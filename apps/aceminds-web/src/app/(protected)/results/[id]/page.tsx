import RequireProfile from '../../../../components/Guard'
import Results from '../../../../views/Results'

export default function Page() {
  return (
    <RequireProfile requireOnboarding>
      <Results />
    </RequireProfile>
  )
}
