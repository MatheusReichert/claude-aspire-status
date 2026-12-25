import type { ClientModule } from 'claude-code'

import type { Card, Level } from '../types'
import type { Texts } from './i18n'

// Plain symbols: fancier ones are missing from common terminal fonts, or drawn
// two cells wide as emoji.
const LOOK = {
  ok: { icon: '●', color: 'success' },
  warning: { icon: '▲', color: 'warning' },
  error: { icon: '×', color: 'error' },
  starting: { icon: '○', color: 'inactive' },
  offline: { icon: '○', color: 'inactive' },
} as const satisfies Record<Level, unknown>

// Aspire's purple, light enough to read on the card's fill.
const BRAND = '#a78bfa'

/** The card itself: a colored bar, the AppHost and its health, the address. */
const AspireCard: ClientModule<Card & { texts: Texts }, boolean> = (card, surface) => {
  const { Box, Text } = surface.elements
  const { texts } = card
  const { icon, color } = LOOK[card.level]
  const isHovered = card.isLink && (surface.state ?? false)
  const fill = isHovered ? 'userMessageBackgroundHover' : 'userMessageBackground'

  surface.onPointer(event => {
    if (event.type === 'enter') surface.setState(true)
    if (event.type === 'leave') surface.setState(false)
    if (event.type === 'down' && event.button === 'left') surface.post('open')
  })

  // Half blocks at the top and bottom: padding of half a row each.
  return (
    <Box flexDirection="column">
      <Text color={fill}>{'▄'.repeat(surface.columns)}</Text>
      <Box>
        <Text color={color} backgroundColor={fill}>▌</Text>
        <Box backgroundColor={fill} flexGrow={1} paddingX={1} gap={1} justifyContent="space-between">
          <Text wrap="truncate">
            <Text bold color={BRAND}>Aspire</Text>
            <Text dimColor> · </Text>
            <Text bold>{card.title}</Text>
          </Text>
          <Box flexShrink={0}>
            <Text color={color}>{icon} {texts[card.level]}</Text>
          </Box>
        </Box>
      </Box>
      <Box>
        <Text color={color} backgroundColor={fill}>▌</Text>
        <Box backgroundColor={fill} flexGrow={1} paddingX={1} gap={1} justifyContent="space-between">
          <Text dimColor={!isHovered} underline={isHovered} wrap="truncate">
            {card.detail ?? (card.level === 'offline' ? texts.cliFailed : texts.noDashboard)}
          </Text>
          {card.isLink && <Text dimColor={!isHovered}>{isHovered ? `${texts.open} →` : '→'}</Text>}
        </Box>
      </Box>
      <Text color={fill}>{'▀'.repeat(surface.columns)}</Text>
    </Box>
  )
}

export default AspireCard
