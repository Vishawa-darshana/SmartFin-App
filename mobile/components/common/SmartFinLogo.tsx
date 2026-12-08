import React from 'react';
import { View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Circle,
  Path,
} from 'react-native-svg';

interface SmartFinLogoProps {
  size?: number;
}

/**
 * Custom vector SmartFin AI money logo matching the user's reference:
 * White rounded-square badge with a green-to-blue vertical gradient circle and bold '$' icon.
 */
export const SmartFinLogo: React.FC<SmartFinLogoProps> = ({ size = 38 }) => {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.26,
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
        borderWidth: 1,
        borderColor: 'rgba(226, 232, 240, 0.9)',
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 3,
      }}
    >
      <Svg width={size * 0.78} height={size * 0.78} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id="finGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#7ac943" />
            <Stop offset="50%" stopColor="#2bb673" />
            <Stop offset="100%" stopColor="#2680c2" />
          </LinearGradient>
        </Defs>

        {/* Outer Gradient Circle Ring */}
        <Circle
          cx="32"
          cy="32"
          r="27"
          stroke="url(#finGrad)"
          strokeWidth="4.8"
          fill="none"
        />

        {/* Bold Gradient Dollar ($) Sign */}
        <Path
          d="M34.5 14V17.8C38.6 18.4 41.5 20.6 42.1 24.3L36.8 25.3C36.3 23.2 34.7 22.1 32.1 22.1C29.4 22.1 27.9 23.2 27.9 25C27.9 26.8 29.5 27.6 33.4 28.6C39.2 30.1 42.6 32.1 42.6 36.9C42.6 41.2 39.4 44.1 34.5 44.8V48.8H29.5V44.8C24.8 44.1 21.6 41.5 21 37.3L26.4 36.2C27.1 38.7 29.1 40.1 32.1 40.1C35.1 40.1 36.8 38.9 36.8 37C36.8 35.1 35.2 34.2 31.1 33.1C25.6 31.7 22.2 29.6 22.2 25.1C22.2 21 25.2 18.4 29.5 17.8V14H34.5Z"
          fill="url(#finGrad)"
        />
      </Svg>
    </View>
  );
};

export default SmartFinLogo;
