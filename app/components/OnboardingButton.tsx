interface OnboardingButtonProps {
  onClick?: () => void;
  children: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  style?: React.CSSProperties;
}

export const OnboardingButton: React.FC<OnboardingButtonProps> = ({
  onClick,
  children,
  icon,
  disabled = false,
  type = 'button',
  className = '',
  style = {},
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    type={type}
    className={`w-full bg-gradient-to-r from-[#567194] to-[#3a4664] text-white rounded-2xl shadow-lg text-base font-medium transition-all duration-300 hover:from-[#4a5f7a] hover:to-[#2d3748] hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed py-3 px-6 ${className}`}
    style={{
      fontFamily: 'Roboto, sans-serif',
      fontWeight: 500,
      minHeight: 48,
      borderRadius: '1rem',
      border: 'none',
      boxShadow: '0 4px 15px rgba(0, 0, 0, 0.1)',
      ...style
    }}
  >
    <div className="flex items-center justify-center gap-2">
      {icon && <div className="w-5 h-5 flex items-center justify-center">{icon}</div>}
      <span>{children}</span>
    </div>
  </button>
); 