# Contributing

## Branches

Work happens on release branches, which are merged into `main`.

| Branch         | Purpose                | Merged into    | Merge method     |
| -------------- | ---------------------- | -------------- | ---------------- |
| `releases/x.y` | Collects one release   | `main`         | Merge commit     |
| `feature/...`  | One feature            | `releases/x.y` | Squash and merge |
| `fix/...`      | One bug fix            | `releases/x.y` | Squash and merge |
| `ci/...`       | Changes to the CI      | `releases/x.y` | Squash and merge |

## Releasing

1. Open a pull request from `releases/x.y` into `main` as a **draft**. Fixes and features can still be merged into the release branch.
2. When everything is merged, click **Ready for review**. This adds the commit "Bump to version x.y" to the release branch.
3. Wait for that commit to appear, then merge the pull request with a **merge commit**. The merge commit is then tagged with the version.

If the pull request is not opened as a draft, the version is bumped right away.

## After a release

Once a release branch has been merged into `main`, only bug fixes may be added to it:

- **Bug fixes** go into the existing release branch, for example `releases/2.12`, which is then merged into `main` again as 2.12.1. There are no release branches like `releases/2.12.1`, so do not delete the release branch after merging.
- **Features** go into a new release branch for the next minor version, for example `releases/2.13`.

## Version numbers

Versions are `major.minor.fix`. The fix part is left out if it is 0. The version is taken from the name of the release branch:

| Release branch  | Version on `main` | New version |
| --------------- | ----------------- | ----------- |
| `releases/2.12` | 2.11.1            | 2.12        |
| `releases/2.12` | 2.12              | 2.12.1      |
| `releases/2.12` | 2.12.1            | 2.12.2      |

Do not change the version in `index.html` by hand. The workflows are in [`.github/workflows`](workflows).
