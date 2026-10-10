import { BrowserRouter, Route, Routes } from 'react-router'
import { AppShell } from '@/components/layout/app-shell'
import { BranchingPage } from '@/pages/branching'
import { CherryPickPage } from '@/pages/cherry-pick'
import { GitignorePage } from '@/pages/gitignore'
import { InitPage } from '@/pages/init'
import { IntroPage } from '@/pages/intro'
import { MergeConflictsPage } from '@/pages/merge-conflicts'
import { MergingPage } from '@/pages/merging'
import { PullRequestsPage } from '@/pages/pull-requests'
import { PushPullFetchPage } from '@/pages/push-pull-fetch'
import { RebasingPage } from '@/pages/rebasing'
import { RemotesPage } from '@/pages/remotes'
import { ResetAndRevertPage } from '@/pages/reset-and-revert'
import { StagingAndCommitsPage } from '@/pages/staging-and-commits'
import { StashPage } from '@/pages/stash'
import { TagsPage } from '@/pages/tags'

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<IntroPage />} />
          <Route path="/init" element={<InitPage />} />
          <Route path="/staging-and-commits" element={<StagingAndCommitsPage />} />
          <Route path="/branching" element={<BranchingPage />} />
          <Route path="/merging" element={<MergingPage />} />
          <Route path="/merge-conflicts" element={<MergeConflictsPage />} />
          <Route path="/rebasing" element={<RebasingPage />} />
          <Route path="/cherry-pick" element={<CherryPickPage />} />
          <Route path="/reset-and-revert" element={<ResetAndRevertPage />} />
          <Route path="/stash" element={<StashPage />} />
          <Route path="/remotes" element={<RemotesPage />} />
          <Route path="/push-pull-fetch" element={<PushPullFetchPage />} />
          <Route path="/pull-requests" element={<PullRequestsPage />} />
          <Route path="/tags" element={<TagsPage />} />
          <Route path="/gitignore" element={<GitignorePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
