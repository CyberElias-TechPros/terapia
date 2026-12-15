'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Box, ButtonBase, Typography } from '@mui/material'
import WbSunnyOutlined from '@mui/icons-material/WbSunnyOutlined'
import MenuBookOutlined from '@mui/icons-material/MenuBookOutlined'
import HandymanOutlined from '@mui/icons-material/HandymanOutlined'
import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined'
import MoodOutlined from '@mui/icons-material/MoodOutlined'
import { tokens } from '../theme'

export const NAV = [
  { href: '/today', label: 'Today', Icon: WbSunnyOutlined },
  { href: '/learn', label: 'Learn', Icon: MenuBookOutlined },
  { href: '/tools', label: 'Tools', Icon: HandymanOutlined },
  { href: '/journal', label: 'Journal', Icon: EditNoteOutlined },
  { href: '/mood', label: 'Mood', Icon: MoodOutlined },
]

/** Screens that belong under "Tools" in the bar, although their addresses do not start with /tools. */
const TOOL_PATHS = ['/tools', '/thought-records', '/steps', '/problems', '/plan']

const under = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`)
const isActive = (pathname: string, href: string) => (href === '/tools' ? TOOL_PATHS.some((p) => under(pathname, p)) : under(pathname, href))

/** Side list on a wide screen, bar along the bottom on a phone. Five places, no badges. */
export function AppNav() {
  const pathname = usePathname() || ''
  return (
    <>
      <Box component="nav" aria-label="Main" className="no-print" sx={{ display: { xs: 'none', md: 'block' }, width: 208, flexShrink: 0, position: 'sticky', top: 120, alignSelf: 'flex-start' }}>
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.5 }}>
          {NAV.map(({ href, label, Icon }) => {
            const active = isActive(pathname, href)
            return (
              <li key={href}>
                <ButtonBase
                  component={Link}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  sx={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    gap: 1.5,
                    px: 2,
                    minHeight: 48,
                    borderRadius: '12px',
                    fontWeight: 700,
                    color: active ? tokens.onSecondaryContainer : 'text.secondary',
                    bgcolor: active ? tokens.secondaryContainer : 'transparent',
                    '&:hover': { bgcolor: active ? tokens.secondaryContainer : tokens.surfaceLow },
                  }}
                >
                  <Icon fontSize="small" />
                  <Typography component="span" sx={{ fontWeight: 700, fontSize: '0.9375rem' }}>
                    {label}
                  </Typography>
                </ButtonBase>
              </li>
            )
          })}
        </Box>
      </Box>

      <Box
        component="nav"
        aria-label="Main"
        className="no-print"
        sx={{
          display: { xs: 'block', md: 'none' },
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1100,
          bgcolor: tokens.surfaceLowest,
          borderTop: `1px solid ${tokens.outlineVariant}`,
          pb: 'env(safe-area-inset-bottom)',
        }}
      >
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {NAV.map(({ href, label, Icon }) => {
            const active = isActive(pathname, href)
            return (
              <li key={href}>
                <ButtonBase
                  component={Link}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  sx={{ width: '100%', flexDirection: 'column', gap: 0.25, py: 1, minHeight: 60, color: active ? tokens.primary : 'text.secondary' }}
                >
                  <Box sx={{ px: 2, py: 0.25, borderRadius: 9999, bgcolor: active ? tokens.secondaryContainer : 'transparent', display: 'inline-flex' }}>
                    <Icon fontSize="small" />
                  </Box>
                  <Typography component="span" sx={{ fontSize: '0.75rem', fontWeight: 700, lineHeight: 1.3 }}>
                    {label}
                  </Typography>
                </ButtonBase>
              </li>
            )
          })}
        </Box>
      </Box>
    </>
  )
}
