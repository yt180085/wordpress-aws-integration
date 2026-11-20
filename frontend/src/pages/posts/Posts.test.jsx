
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest'

import {
  render,
  screen,
  fireEvent,
  cleanup,
} from '@testing-library/react'

import Posts from './Posts'

const mockPosts = [
  {
    event_id: 'event-1',
    event_type: 'post.published',
    occurred_at: '2026-11-19T10:00:00Z',
    content: {
      id: 1,
      title: 'React Testing',
      content_text: 'Learning React testing',
      content_html: '<p>React content</p>',
      type: 'post',
      featured_image: 'https://example.com/react.jpg',
      url: 'https://example.com/react',
    },
  },
  {
    event_id: 'event-2',
    event_type: 'post.published',
    occurred_at: '2026-11-18T10:00:00Z',
    content: {
      id: 2,
      title: 'WordPress Guide',
      content_text: 'Learning WordPress',
      type: 'post',
      url: 'https://example.com/wordpress',
    },
  },
]

describe('Posts component', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          items: mockPosts,
        }),
      })
    )
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('displays heading, posts and images', async () => {
    render(<Posts />)

    expect(
      screen.getByText('WordPress Posts')
    ).toBeInTheDocument()

    expect(
      await screen.findByText('React Testing')
    ).toBeInTheDocument()

    expect(
      screen.getByText('WordPress Guide')
    ).toBeInTheDocument()

    expect(
      screen.getByAltText('React Testing')
    ).toHaveAttribute(
      'src',
      'https://example.com/react.jpg'
    )

    expect(
      screen.getByText('No image available')
    ).toBeInTheDocument()
  })

  it('filters posts and displays empty state when no results match', async () => {
    render(<Posts />)

    await screen.findByText('React Testing')

    const searchInput = screen.getByPlaceholderText(
      'Search WordPress posts by title...'
    )

    fireEvent.change(searchInput, {
      target: { value: 'wordpress' },
    })

    expect(
      screen.getByText('WordPress Guide')
    ).toBeInTheDocument()

    expect(
      screen.queryByText('React Testing')
    ).not.toBeInTheDocument()

    fireEvent.change(searchInput, {
      target: { value: 'not-found' },
    })

    expect(
      screen.getByText('No posts found')
    ).toBeInTheDocument()
  })

  it('handles API errors and successfully retries fetching posts', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
    })

    render(<Posts />)

    expect(
      await screen.findByText(
        'Failed to load posts. HTTP 500'
      )
    ).toBeInTheDocument()

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        items: mockPosts,
      }),
    })

    fireEvent.click(
      screen.getByRole('button', { name: 'Try Again' })
    )

    expect(
      await screen.findByText('React Testing')
    ).toBeInTheDocument()

    expect(
      screen.getByText('WordPress Guide')
    ).toBeInTheDocument()
  })
})
