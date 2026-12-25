import type { ClientModule } from 'claude-code'

import type { Card, Level } from '../types'

// Plain symbols: fancier ones are missing from common terminal fonts, or drawn
// two cells wide as emoji.
const LOOK = {
  ok: { icon: '●', label: 'saudável', color: 'success' },
  warning: { icon: '▲', label: 'atenção', color: 'warning' },
  error: { icon: '×', label: 'com falha', color: 'error' },
  starting: { icon: '○', label: 'iniciando', color: 'inactive' },
  offline: { icon: '○', label: 'offline', color: 'inactive' },
} as const satisfies Record<Level, unknown>

// Aspire's purple, light enough to read on the card's fill.
const BRAND = '#a78bfa'

/** The card itself: a colored bar, the AppHost and its health, the address. */
const AspireCard: ClientModule<Card, boolean> = (card, surface) => {
  const { Box, Text } = surface.elements
  const { icon, label, color } = LOOK[card.level]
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
            <Text color={color}>{icon} {label}</Text>
          </Box>
        </Box>
      </Box>
      <Box>
        <Text color={color} backgroundColor={fill}>▌</Text>
        <Box backgroundColor={fill} flexGrow={1} paddingX={1} gap={1} justifyContent="space-between">
          <Text dimColor={!isHovered} underline={isHovered} wrap="truncate">
            {card.detail}
          </Text>
          {card.isLink && <Text dimColor={!isHovered}>{isHovered ? 'abrir →' : '→'}</Text>}
        </Box>
      </Box>
      <Text color={fill}>{'▀'.repeat(surface.columns)}</Text>
    </Box>
  )
}

export default AspireCard
