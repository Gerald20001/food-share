# Contributing to Food Share

Try the [public demo](https://food-share-kyiv.cappedmanatee4.chatgpt.site/) for interface feedback. Run the [local demo](README.md#try-a-pickup) for a real API with disposable accounts. The client is in `src/` and the API is in `backend/`.

## Useful first contributions

- Try the map and booking form with a keyboard. Report the first control you could not reach or identify.
- Switch between English and Ukrainian. Check the same offer in the map, booking history and organization dashboard. Suggest a translation with the screen name and original text.
- Try two volunteers requesting the same batch. Improve the explanation a volunteer sees when another person claimed it first.

[Open an issue](https://github.com/Gerald20001/food-share/issues/new) with the language, device, steps, expected behavior and what happened. Use sample data and redact names, addresses, tokens and private messages. See [security reporting](SECURITY.md) for sensitive issues.

## Sending a change

1. Fork the repository and create a focused branch from `master`.
2. Install both sets of dependencies using `npm ci` and `npm ci --prefix backend`.
3. Keep user-facing text in both languages in `src/i18n/index.js`. Add a regression case in `backend/test/api.test.js` for changes to permissions or booking states. Cover shared pickup rules in `tests/showcase.test.js` too.
4. Run `npm run check`. For UI changes, repeat the demo in both roles and include the steps you tested in the pull request.
5. Open a pull request against `master` explaining who benefits and how to verify the change. Mention any schema or configuration changes.

Food Share uses the [MIT license](LICENSE).
