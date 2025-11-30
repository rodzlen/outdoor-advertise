import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    fontFamily: {
      sans: ['Pretendard Variable', 'Pretendard', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'Roboto', 'Helvetica Neue', 'Segoe UI', 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', 'sans-serif'],
      mono: ['Pretendard Variable', 'Pretendard', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'Liberation Mono', 'Menlo', 'monospace'],
    },
    container: {
      center: true,
      padding: {
        DEFAULT: '1rem',
        sm: '1.5rem',
        lg: '2rem',
        xl: '2.5rem',
        '2xl': '3rem',
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1400px',
      },
    },
    screens: {
      xs: '475px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1400px',
    },
    extend: {
      // ========================================
      // Typography System
      // ========================================
      fontSize: {
        // Display (큰 제목용)
        'display-lg': ['48px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        'display-md': ['40px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        'display-sm': ['36px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],

        // Heading (제목용)
        'heading-xl': ['32px', { lineHeight: '1.3', letterSpacing: '-0.025em' }],
        'heading-lg': ['28px', { lineHeight: '1.3', letterSpacing: '-0.018em' }],
        'heading-md': ['24px', { lineHeight: '1.4', letterSpacing: '-0.017em' }],
        'heading-sm': ['20px', { lineHeight: '1.4', letterSpacing: '-0.025em' }],
        'heading-xs': ['18px', { lineHeight: '1.5', letterSpacing: '0' }],

        // Body (본문용)
        'body-lg': ['16px', { lineHeight: '1.6', letterSpacing: '-0.025em' }],
        'body-md': ['14px', { lineHeight: '1.6', letterSpacing: '-0.025em' }],
        'body-sm': ['13px', { lineHeight: '1.5', letterSpacing: '-0.02em' }],

        // Caption (작은 텍스트)
        'caption-lg': ['12px', { lineHeight: '1.5', letterSpacing: '0' }],
        'caption-md': ['11px', { lineHeight: '1.5', letterSpacing: '0' }],
        'caption-sm': ['10px', { lineHeight: '1.5', letterSpacing: '0' }],
      },

      colors: {
        // ========================================
        // 브랜드 색상
        // ========================================
        brand: {
          primary: '#6040B0',
          'primary-dark': '#5030A0',
          'primary-light': '#4F3599',
        },

        // ========================================
        // 시맨틱 색상
        // ========================================
        error: '#dc0000',
        success: '#098200',
        warning: '#FFA500',
        info: '#0066CC',

        // ========================================
        // 중립 색상 (Gray Scale) - 9단계
        // ========================================
        neutral: {
          0: '#FFFFFF',
          50: '#F7F7FB',
          100: '#F1F1F5',
          200: '#E5E5EC',
          300: '#CCCCCC',
          400: '#999999',
          500: '#767676',
          600: '#555555',
          700: '#222222',
          800: '#111111',
          900: '#000000',
        },

        // ========================================
        // Shadcn/UI 호환 (기존 유지)
        // ========================================
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#6040B0',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      // ========================================
      // Shadow System (Elevation)
      // ========================================
      boxShadow: {
        'elevation-1': '0px 1px 3px 0px rgba(0, 0, 0, 0.08)',
        'elevation-2': '0px 2px 8px 0px rgba(0, 0, 0, 0.08)',
        'elevation-3': '0px 4px 12px 0px rgba(0, 0, 0, 0.12)',
        'elevation-4': '0px 8px 24px 0px rgba(0, 0, 0, 0.16)',
        'elevation-5': '0px 16px 32px 0px rgba(0, 0, 0, 0.20)',
        'floating': '0 0 1px 0 rgba(0, 0, 0, 0.02), 0 6px 8px 0 rgba(0, 0, 0, 0.10), 0 16px 56px 0 rgba(0, 0, 0, 0.20)',
        'inner': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
      },

      // ========================================
      // Border Radius System
      // ========================================
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        // 컴포넌트별 (의미론적)
        'button': '9999px',
        'card': '16px',
        'input': '8px',
        'modal': '24px',
        'badge': '100px',
        'dropdown': '12px',
      },

      // ========================================
      // Transition System
      // ========================================
      transitionDuration: {
        'fast': '150ms',
        'normal': '300ms',
        'slow': '500ms',
      },

      transitionTimingFunction: {
        'ease-in-out-smooth': 'cubic-bezier(0.4, 0, 0.2, 1)',
        'ease-out-back': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },

      // ========================================
      // Focus Ring System
      // ========================================
      ringColor: {
        'focus-primary': 'rgba(96, 64, 176, 0.2)',
        'focus-neutral': 'rgba(17, 17, 17, 0.2)',
      },

      ringWidth: {
        'focus': '2px',
      },

      // ========================================
      // Z-index System
      // ========================================
      zIndex: {
        'base': '0',
        'dropdown': '10',
        'sticky': '20',
        'modal-backdrop': '30',
        'modal': '40',
        'popover': '50',
        'tooltip': '60',
        'notification': '70',
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'zoom-in': 'zoomIn 0.2s ease-out',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        zoomIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      lineHeight: {
        'extra-tight': '1.1',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
      aspectRatio: {
        '4/3': '4 / 3',
        '3/2': '3 / 2',
        '5/4': '5 / 4',
      },

      // ========================================
      // Icon Size System
      // ========================================
      width: {
        'icon-xs': '12px',
        'icon-sm': '14px',
        'icon-md': '16px',
        'icon-lg': '20px',
        'icon-xl': '24px',
        'icon-2xl': '32px',
      },
      height: {
        'icon-xs': '12px',
        'icon-sm': '14px',
        'icon-md': '16px',
        'icon-lg': '20px',
        'icon-xl': '24px',
        'icon-2xl': '32px',
      },
    },
  },
  plugins: [
    function({ addUtilities, addComponents }: { addUtilities: any; addComponents: any }) {
      const newUtilities = {
        '.scrollbar-hide': {
          '-ms-overflow-style': 'none',  /* IE and Edge */
          'scrollbar-width': 'none',  /* Firefox */
        },
        '.scrollbar-hide::-webkit-scrollbar': {
          'display': 'none',  /* Safari and Chrome */
        },
        '.line-clamp-1': {
          'overflow': 'hidden',
          'display': '-webkit-box',
          '-webkit-box-orient': 'vertical',
          '-webkit-line-clamp': '1',
        },
        '.line-clamp-2': {
          'overflow': 'hidden',
          'display': '-webkit-box',
          '-webkit-box-orient': 'vertical',
          '-webkit-line-clamp': '2',
        },
        '.line-clamp-3': {
          'overflow': 'hidden',
          'display': '-webkit-box',
          '-webkit-box-orient': 'vertical',
          '-webkit-line-clamp': '3',
        },
      }
      addUtilities(newUtilities, ['responsive', 'hover'])

      // ========================================
      // 반응형 Typography Plugin
      // ========================================
      addComponents({
        // Responsive Heading XL: 20px → 24px → 28px → 32px
        '.text-responsive-heading-xl': {
          fontSize: '20px',
          lineHeight: '1.4',
          letterSpacing: '-0.025em',
          '@screen sm': {
            fontSize: '24px',
            lineHeight: '1.35',
          },
          '@screen md': {
            fontSize: '28px',
            lineHeight: '1.3',
          },
          '@screen lg': {
            fontSize: '32px',
            lineHeight: '1.3',
            letterSpacing: '-0.025em',
          },
        },

        // Responsive Body: 13px → 14px → 16px
        '.text-responsive-body': {
          fontSize: '13px',
          lineHeight: '1.5',
          '@screen sm': {
            fontSize: '14px',
            lineHeight: '1.6',
            letterSpacing: '-0.025em',
          },
          '@screen lg': {
            fontSize: '16px',
            letterSpacing: '-0.025em',
          },
        },

        // Responsive Caption: 10px → 11px → 12px
        '.text-responsive-caption': {
          fontSize: '10px',
          lineHeight: '1.5',
          '@screen sm': {
            fontSize: '11px',
          },
          '@screen md': {
            fontSize: '12px',
          },
        },
      })
    }
  ],
}

export default config
