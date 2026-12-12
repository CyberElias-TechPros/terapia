'use client'

// react-router → next/navigation compatibility shim.
// Keeps the app's `<Link to="…">` / `navigate(…)` call sites unchanged.
import NextLink from 'next/link'
import type { LinkProps as NextLinkProps } from 'next/link'
import { useRouter } from 'next/navigation'
import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from 'react'

export type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> &
  Pick<NextLinkProps, 'replace' | 'scroll' | 'prefetch' | 'shallow' | 'locale'> & {
    to: string
    children?: ReactNode
  }

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, replace, scroll, prefetch, shallow, locale, ...rest },
  ref,
) {
  return (
    <NextLink
      ref={ref}
      href={to}
      {...(rest as object)}
      {...{ replace, scroll, prefetch, shallow, locale }}
    />
  )
})
Link.displayName = 'Link'

export function useNavigate() {
  const router = useRouter()
  return (to: string, opts?: { replace?: boolean; state?: unknown }) => {
    if (opts?.replace) {
      void router.replace(to)
    } else {
      void router.push(to)
    }
  }
}
