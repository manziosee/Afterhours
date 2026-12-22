'use client'

import { Check, Plus } from 'lucide-react'
import { toggleFollow, useFollows, type FollowedTeam } from '@/lib/follows'

export function FollowButton({ team }: { team: FollowedTeam }) {
  const { follows, ready } = useFollows()
  const following = follows.some((item) => item.league === team.league && item.id === team.id)
  return (
    <button type="button" className={`follow-button ${following ? 'is-following' : ''}`} onClick={() => toggleFollow(team)} aria-pressed={following} disabled={!ready}>
      {following ? <Check size={15} /> : <Plus size={15} />}
      {following ? 'Following' : 'Follow team'}
    </button>
  )
}
