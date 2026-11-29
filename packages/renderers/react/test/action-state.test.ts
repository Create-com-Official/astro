import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import React from 'react';
import { createServer, type ViteDevServer } from 'vite';

// Mirrors the `withState()` action from `@astrojs/react/actions`: React only applies a
// postback result to a `useActionState()` action that has `$$FORM_ACTION` and whose
// `$$IS_SIGNATURE_EQUAL` accepts the submitted action name.
function formAction() {
	const action = () => {};
	action.$$FORM_ACTION = () => ({ action: '?_action=like', method: 'POST', data: new FormData() });
	action.$$IS_SIGNATURE_EQUAL = (name: string) => name === 'like';
	action.bind = () => action;
	return action;
}

function Like({ id }: { id: string }) {
	const [state, action] = React.useActionState(formAction() as any, 0);
	return React.createElement(
		'form',
		{ action, id },
		React.createElement('button', null, `${id}: ${state}`),
	);
}

function Note() {
	return React.createElement('p', null, 'Thanks');
}

describe('@astrojs/react-renderer: useActionState()', () => {
	let server: ViteDevServer;
	let renderer: any;

	before(async () => {
		server = await createServer({ configFile: false, server: { middlewareMode: true } });
		({ default: renderer } = await server.ssrLoadModule(
			new URL('../src/server.ts', import.meta.url).pathname,
		));
	});

	after(async () => {
		await server.close();
	});

	function page(actionKey?: string) {
		const request = actionKey
			? new Request('https://example.com/?_action=like', {
					method: 'POST',
					body: new URLSearchParams({ $ACTION_KEY: actionKey }),
				})
			: new Request('https://example.com/');
		const context = { result: { request, actionResult: actionKey ? 1 : undefined } };
		return async (Component: any, props: Record<string, any>) => {
			const { html } = await renderer.renderToStaticMarkup.call(context, Component, props, {});
			return {
				label: /<button>([^<]*)<\/button>/.exec(html)?.[1],
				actionKey: /name="\$ACTION_KEY" value="([^"]+)"/.exec(html)?.[1],
			};
		};
	}

	it('applies a form result only to the island of a component that submitted it', async () => {
		const render = page();
		const a = await render(Like, { id: 'a' });
		const b = await render(Like, { id: 'b' });
		assert.notEqual(a.actionKey, b.actionKey);

		const renderAfterPost = page(b.actionKey);
		assert.equal((await renderAfterPost(Like, { id: 'a' })).label, 'a: 0');
		assert.equal((await renderAfterPost(Like, { id: 'b' })).label, 'b: 1');
	});

	it('keeps the key of the first island when other components render before it', async () => {
		const { actionKey } = await page()(Like, { id: 'a' });

		const renderAfterPost = page(actionKey);
		await renderAfterPost(Note, {});
		assert.equal((await renderAfterPost(Like, { id: 'a' })).label, 'a: 1');
	});

	it('uses a key passed to the island', async () => {
		const render = page();
		const keyed = await render(Like, { id: 'a', key: 'a' });
		const unkeyed = await render(Like, { id: 'b' });
		const keyedElsewhere = await page()(Like, { id: 'a', key: 'a' });
		assert.equal(keyed.actionKey, keyedElsewhere.actionKey);
		assert.notEqual(keyed.actionKey, unkeyed.actionKey);
	});
});
