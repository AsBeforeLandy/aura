import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { Typography, Title, Text, Paragraph } from './index';
import { LocaleProvider, enUS } from '../locale';

describe('Typography', () => {
  /* ===== Title ===== */
  describe('Title', () => {
    it('should render children', () => {
      const { getByText } = render(<Title>Hello</Title>);
      expect(getByText('Hello')).toBeDefined();
    });

    it('should render h1 by default (level=1)', () => {
      const { container } = render(<Title>Hello</Title>);
      expect(container.querySelector('h1')).not.toBeNull();
      expect(
        container
          .querySelector('h1')!
          .classList.contains('aura-typography-title'),
      ).toBe(true);
      expect(
        container
          .querySelector('h1')!
          .classList.contains('aura-typography-title-1'),
      ).toBe(true);
    });

    it('should render h3 for level=3', () => {
      const { container } = render(<Title level={3}>Sub</Title>);
      expect(container.querySelector('h3')).not.toBeNull();
      expect(
        container
          .querySelector('h3')!
          .classList.contains('aura-typography-title-3'),
      ).toBe(true);
    });

    it('should render h5 for level=5', () => {
      const { container } = render(<Title level={5}>Small</Title>);
      expect(container.querySelector('h5')).not.toBeNull();
    });

    it('should merge className', () => {
      const { container } = render(<Title className="custom">Test</Title>);
      const el = container.querySelector('h1')!;
      expect(el.classList.contains('custom')).toBe(true);
    });
  });

  /* ===== Text ===== */
  describe('Text', () => {
    it('should render children', () => {
      const { getByText } = render(<Text>Hello</Text>);
      expect(getByText('Hello')).toBeDefined();
    });

    it('should render span with base class', () => {
      const { container } = render(<Text>Hi</Text>);
      const span = container.querySelector('span')!;
      expect(span.classList.contains('aura-typography-text')).toBe(true);
    });

    it('should apply variant class', () => {
      const { container } = render(<Text variant="danger">Error</Text>);
      const span = container.querySelector('span')!;
      expect(span.classList.contains('aura-typography-text-danger')).toBe(true);
    });

    it('should not add variant class for default', () => {
      const { container } = render(<Text variant="default">Plain</Text>);
      const span = container.querySelector('span')!;
      expect(span.classList.contains('aura-typography-text-default')).toBe(
        false,
      );
    });

    it('should apply strong modifier', () => {
      const { container } = render(<Text strong>Bold</Text>);
      expect(
        container
          .querySelector('span')!
          .classList.contains('aura-typography-text-strong'),
      ).toBe(true);
    });

    it('should apply underline modifier', () => {
      const { container } = render(<Text underline>Line</Text>);
      expect(
        container
          .querySelector('span')!
          .classList.contains('aura-typography-text-underline'),
      ).toBe(true);
    });

    it('should apply code modifier', () => {
      const { container } = render(<Text code>Code</Text>);
      expect(
        container
          .querySelector('span')!
          .classList.contains('aura-typography-text-code'),
      ).toBe(true);
    });

    it('should apply mark modifier', () => {
      const { container } = render(<Text mark>Mark</Text>);
      expect(
        container
          .querySelector('span')!
          .classList.contains('aura-typography-text-mark'),
      ).toBe(true);
    });

    it('should wrap in del when delete prop is true', () => {
      const { container } = render(<Text delete>Deleted</Text>);
      expect(container.querySelector('del')).not.toBeNull();
    });

    it('should support all variants', () => {
      const variants = [
        'default',
        'secondary',
        'success',
        'warning',
        'danger',
      ] as const;
      variants.forEach((variant) => {
        const { unmount, container } = render(
          <Text variant={variant}>{variant}</Text>,
        );
        const span = container.querySelector('span')!;
        expect(span.classList.contains('aura-typography-text')).toBe(true);
        if (variant !== 'default') {
          expect(
            span.classList.contains(`aura-typography-text-${variant}`),
          ).toBe(true);
        }
        unmount();
      });
    });
  });

  /* ===== Paragraph ===== */
  describe('Paragraph', () => {
    it('should render children', () => {
      const { getByText } = render(<Paragraph>Content</Paragraph>);
      expect(getByText('Content')).toBeDefined();
    });

    it('should render p element with base class', () => {
      const { container } = render(<Paragraph>P</Paragraph>);
      const p = container.querySelector('p')!;
      expect(p.classList.contains('aura-typography-paragraph')).toBe(true);
    });

    it('should apply ellipsis class', () => {
      const { container } = render(<Paragraph ellipsis>Long</Paragraph>);
      expect(
        container
          .querySelector('p')!
          .classList.contains('aura-typography-paragraph-ellipsis'),
      ).toBe(true);
    });
  });

  /* ===== Typography 复合组件 ===== */
  describe('Typography compound', () => {
    it('should expose Title, Text, Paragraph on Typography object', () => {
      expect(Typography.Title).toBe(Title);
      expect(Typography.Text).toBe(Text);
      expect(Typography.Paragraph).toBe(Paragraph);
    });

    it('should render Typography wrapper with children', () => {
      const { getByText } = render(
        <Typography>
          <Typography.Title>Header</Typography.Title>
        </Typography>,
      );
      expect(getByText('Header')).toBeDefined();
    });

    it('should render Typography with base class', () => {
      const { container } = render(<Typography>Wrap</Typography>);
      expect(
        container.querySelector('span')!.classList.contains('aura-typography'),
      ).toBe(true);
    });

    it('should render semantic tags strong, code, mark, i, kbd and disabled', () => {
      const { container } = render(
        <Text strong code mark italic keyboard disabled>
          语义文本
        </Text>,
      );
      expect(container.querySelector('strong')).not.toBeNull();
      expect(container.querySelector('code')).not.toBeNull();
      expect(container.querySelector('mark')).not.toBeNull();
      expect(container.querySelector('i')).not.toBeNull();
      expect(container.querySelector('kbd')).not.toBeNull();
      expect(
        container.querySelector('.aura-typography-text-disabled'),
      ).not.toBeNull();
    });

    it('should support copyable, editable, ellipsis expandable and locale', () => {
      const onCopy = vi.fn();
      const onChange = vi.fn();
      const { getByRole, container } = render(
        <LocaleProvider locale={enUS}>
          <Paragraph
            copyable={{ text: 'custom-copy', onCopy }}
            editable={{ onChange }}
            ellipsis={{ rows: 2, expandable: true }}
          >
            Initial content
          </Paragraph>
        </LocaleProvider>,
      );

      // 复制
      const copyBtn = getByRole('button', { name: 'Copy' });
      fireEvent.click(copyBtn);
      expect(onCopy).toHaveBeenCalledTimes(1);
      expect(getByRole('button', { name: 'Copied' })).toBeDefined();

      // 展开/收起省略
      const expandBtn = getByRole('button', { name: 'Expand' });
      fireEvent.click(expandBtn);
      expect(getByRole('button', { name: 'Collapse' })).toBeDefined();

      // 编辑
      const editBtn = getByRole('button', { name: 'Edit' });
      fireEvent.click(editBtn);
      const input = container.querySelector(
        '.aura-typography-edit-input',
      ) as HTMLInputElement;
      expect(input).not.toBeNull();
      fireEvent.change(input, { target: { value: 'Updated content' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onChange).toHaveBeenCalledWith('Updated content');
    });

    it('should render Typography.Link and block click when disabled', () => {
      const onClick = vi.fn();
      const { container, rerender } = render(
        <Typography.Link href="https://example.com" onClick={onClick}>
          外链
        </Typography.Link>,
      );
      const a = container.querySelector('a')!;
      expect(a.getAttribute('href')).toBe('https://example.com');

      rerender(
        <Typography.Link href="https://example.com" disabled onClick={onClick}>
          禁用外链
        </Typography.Link>,
      );
      const disabledA = container.querySelector('a')!;
      expect(disabledA.getAttribute('href')).toBeNull();
      expect(disabledA.getAttribute('aria-disabled')).toBe('true');
      fireEvent.click(disabledA);
      expect(onClick).not.toHaveBeenCalled();
    });
  });
});
