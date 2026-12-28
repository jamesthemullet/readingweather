<script lang="ts">
	import type { ForecastVerdict } from '$lib/data/forecast-verdicts/types';
	import { ensureImageAltText } from '$lib/imageAlt';
	import { injectKofiWidget } from '$lib/kofi';
	import { sanitize } from '$lib/sanitize';
	import type { AllPostsNode } from '$lib/types';

	type Props = {
		posts: AllPostsNode[];
		preview?: boolean;
		verdicts?: Record<string, ForecastVerdict>;
	};

	const { posts, preview = false, verdicts }: Props = $props();

	const firstParagraph = (content: string): string => {
		const first = content.split(/<\/?p>/).find((p) => p.trim() !== '');
		return first ? `<p>${first}</p>` : '';
	};
</script>

<ul>
	{#each posts as post, i}
		<li>
			<article class="post" aria-labelledby="post-heading-{post.slug}">
				{#if post.featuredImage?.node?.sourceUrl}
					<a href="/{post.slug}" aria-hidden="true" tabindex="-1">
						<img
							src={post.featuredImage.node.sourceUrl}
							srcset={post.featuredImage.node.srcSet}
							sizes="(min-width: 768px) 700px, 100vw"
							alt={post.featuredImage?.node?.altText || ''}
							width={post.featuredImage.node.mediaDetails?.width ?? undefined}
							height={post.featuredImage.node.mediaDetails?.height ?? undefined}
							loading={i === 0 ? 'eager' : 'lazy'}
							fetchpriority={i === 0 ? 'high' : undefined}
							decoding={i === 0 ? undefined : 'async'}
						/>
					</a>
				{/if}
				<h2 id="post-heading-{post.slug}"><a href="/{post.slug}">{post.title}</a></h2>
				{#if verdicts?.[post.slug]}
					<p class="verdict-badge">
						<a href="/{post.slug}#forecast-verdict-heading" aria-label="How did it go? {verdicts[post.slug].score}/10. Read Claude's analysis of {post.title}">
							How did it go? <strong>{verdicts[post.slug].score}/10</strong> – read Claude's analysis
						</a>
					</p>
				{/if}
			{#if preview}
					<div class="content">{@html sanitize(ensureImageAltText(firstParagraph(post.content)))}</div>
					<a href="/{post.slug}" class="read-more" aria-label="Read full forecast: {post.title}">Read full forecast</a>
				{:else}
					<div class="content">{@html sanitize(ensureImageAltText(injectKofiWidget(post.content)))}</div>
					<div class="comment-link">
						<a href="/{post.slug}#comments" aria-label="View or add a comment on {post.title}">View or add a comment</a>
					</div>
				{/if}
			</article>
		</li>
	{/each}
</ul>
