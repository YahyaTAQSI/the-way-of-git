export interface TopicMeta {
  id: string
  path: string
  label: string
}

export interface TopicGroup {
  label: string
  topics: TopicMeta[]
}

export const TOPIC_GROUPS: TopicGroup[] = [
  {
    label: 'Getting started',
    topics: [
      { id: 'intro', path: '/', label: 'What is git?' },
      { id: 'init', path: '/init', label: 'git init' },
      { id: 'staging-and-commits', path: '/staging-and-commits', label: 'Staging & commits' },
    ],
  },
  {
    label: 'Branching & history',
    topics: [
      { id: 'branching', path: '/branching', label: 'Branches & checkout' },
      { id: 'merging', path: '/merging', label: 'Merging' },
      { id: 'merge-conflicts', path: '/merge-conflicts', label: 'Merge conflicts' },
      { id: 'rebasing', path: '/rebasing', label: 'Rebasing' },
      { id: 'cherry-pick', path: '/cherry-pick', label: 'Cherry-pick' },
    ],
  },
  {
    label: 'Undoing things',
    topics: [
      { id: 'reset-and-revert', path: '/reset-and-revert', label: 'Reset vs revert' },
      { id: 'stash', path: '/stash', label: 'Stash' },
    ],
  },
  {
    label: 'Remote collaboration',
    topics: [
      { id: 'remotes', path: '/remotes', label: 'Remotes' },
      { id: 'push-pull-fetch', path: '/push-pull-fetch', label: 'Push, pull & fetch' },
      { id: 'pull-requests', path: '/pull-requests', label: 'Pull / merge requests' },
    ],
  },
  {
    label: 'Extras',
    topics: [
      { id: 'tags', path: '/tags', label: 'Tags' },
      { id: 'gitignore', path: '/gitignore', label: '.gitignore' },
    ],
  },
]

export const ALL_TOPICS: TopicMeta[] = TOPIC_GROUPS.flatMap(g => g.topics)
