# Contributing

Thank you for wanting to help. You can write in English or Chinese（中文也可以）.

Mini Taiwan Pulse is a personal project run by one person in spare time. Replies may take a while, and not every idea will fit. Opening an issue before you start saves you wasted work.

## Ways to help

- **Report a mistake.** Wrong data, a broken layer or a poor translation all count. [Open an issue](https://github.com/ianlkl11234s/mini-taiwan-pulse/issues/new/choose) and include a share link from the map.
- **Suggest a data source.** Tell us where the data is and what its license allows. We can only add data that may be shown in public.
- **Fix something small.** Typos, translations and small bugs can go straight to a pull request.
- **Change something bigger.** Open an issue first and wait for a reply.

New layers usually need data work in repositories that are not public, so please suggest them in an issue instead of sending code.

## Send a pull request

1. Fork the repository and create a branch from `develop`, such as `fix/legend-typo`.
2. Follow [Run it on your computer](README.md#run-it-on-your-computer) to start the site.
3. Make your change. Keep each pull request to one topic.
4. Run the checks:

   ```bash
   npm run verify
   ```

   This compares your branch with `origin/develop`. If you cloned with `--depth 1` and it fails to compare, run `git fetch --unshallow` first.

5. Open a pull request to `develop`. Say what changed and why, and add a screenshot if the screen looks different.

Use [Conventional Commits](https://www.conventionalcommits.org) for commit messages, such as `fix: correct the legend label`.

The site has three languages. If you change text on screen, update `en`, `ja` and `zh-TW` in `src/i18n/locales/`. If you can't write one of them, say so in the pull request.

For the code structure and design rules, see the [maintainer guide](docs/MAINTAINING.md) (in Chinese).

## Keep secrets out

Never put API keys, passwords or personal data in an issue, a commit or a screenshot.

If you find a security problem, please don't post the details in public. Send a message on [Threads](https://www.threads.com/@ianlkl1314) instead.

## License

By contributing, you agree that your code is released under the [MIT License](LICENSE). Please also follow our [code of conduct](CODE_OF_CONDUCT.md).
