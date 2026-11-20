
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react'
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

  it('displays the page heading', async () => {
    render(<Posts />)

    expect(
      screen.getByText('WordPress Posts')
    ).toBeInTheDocument()

    expect(
      await screen.findByText('React Testing')
    ).toBeInTheDocument()
  })

  it('displays posts and their images', async () => {
    render(<Posts />)

    expect(
      await screen.findByText('React Testing')
    ).toBeInTheDocument()

    expect(
      screen.getByText('WordPress Guide')
    ).toBeInTheDocument()

    expect(
      screen.getByAltText('React Testing')
    ).toHaveAttribute('src', 'https://example.com/react.jpg')

    expect(
      screen.getByText('No image available')
    ).toBeInTheDocument()
  })

  it('filters posts by title', async () => {
    render(<Posts />)

    await screen.findByText('React Testing')

    fireEvent.change(
      screen.getByPlaceholderText(
        'Search WordPress posts by title...'
      ),
      { target: { value: 'wordpress' } }
    )

    expect(
      screen.getByText('WordPress Guide')
    ).toBeInTheDocument()

    expect(
      screen.queryByText('React Testing')
    ).not.toBeInTheDocument()
  })

  it('shows empty state when no posts match', async () => {
    render(<Posts />)

    await screen.findByText('React Testing')

    fireEvent.change(
      screen.getByPlaceholderText(
        'Search WordPress posts by title...'
      ),
      { target: { value: 'not-found' } }
    )

    expect(
      screen.getByText('No posts found')
    ).toBeInTheDocument()
  })



    it('navigates between pages', async () => {
    const manyPosts = Array.from({ length: 12 }, (_, index) => ({
        event_id: `event-${index + 1}`,
        event_type: 'post.published',
        occurred_at: `2026-11-${String(19 - index).padStart(2, '0')}T10:00:00Z`,
        content: {
        id: index + 1,
        title: `Post ${index + 1}`,
        content_text: `Description ${index + 1}`,
        },
    }))

    fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
        success: true,
        items: manyPosts,
        }),
    })

    render(<Posts />)

    expect(await screen.findByText('Post 1')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
    expect(screen.queryByText('Post 11')).not.toBeInTheDocument()

    const nextButton = document.querySelector('.lucide-chevron-right').closest('button')

    fireEvent.click(nextButton)

    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument()
    expect(screen.getByText('Post 11')).toBeInTheDocument()
    })


  it('displays an API error when fetching posts fails', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
    })

    render(<Posts />)

    expect(
      await screen.findByText('Failed to load posts. HTTP 500')
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Try Again' })
    ).toBeInTheDocument()
  })

    it('retries fetching posts when Try Again is clicked', async () => {
    // First API request fails
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
    })

    render(<Posts />)

    // Confirm the error appears
    expect(
      await screen.findByText('Failed to load posts. HTTP 500')
    ).toBeInTheDocument()

    // Prepare a successful response for the retry
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        items: mockPosts,
      }),
    })

    // Click Try Again
    fireEvent.click(
      screen.getByRole('button', { name: 'Try Again' })
    )

    // Confirm posts load successfully
    expect(
      await screen.findByText('React Testing')
    ).toBeInTheDocument()

    expect(
      screen.getByText('WordPress Guide')
    ).toBeInTheDocument()
  })

    it('refreshes posts when Refresh is clicked', async () => {
    render(<Posts />)

    // Wait for initial posts to load
    expect(
      await screen.findByText('React Testing')
    ).toBeInTheDocument()

    // Prepare updated posts for the refresh request
    const updatedPosts = [
      {
        event_id: 'event-3',
        event_type: 'post.published',
        occurred_at: '2026-11-20T10:00:00Z',
        content: {
          id: 3,
          title: 'Updated React Guide',
          content_text: 'Updated content',
          type: 'post',
        },
      },
    ]

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        items: updatedPosts,
      }),
    })

    // Click Refresh
    fireEvent.click(
      screen.getByRole('button', { name: 'Refresh' })
    )

    // Confirm updated posts appear
    expect(
      await screen.findByText('Updated React Guide')
    ).toBeInTheDocument()

    expect(
      screen.queryByText('React Testing')
    ).not.toBeInTheDocument()

    expect(fetch).toHaveBeenCalledTimes(2)
  })
})
