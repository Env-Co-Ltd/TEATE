import React from 'react';
import { Volume, VolumeX, Play, Pause, Music, RotateCcw } from 'lucide-react';
import { useLanguage } from '../../providers/LanguageProvider';

interface SoundSettingsPanelProps {
  countSoundLevel: number;
  toggleCountSoundLevel: () => void;
  bgmEnabled: boolean;
  setBgmEnabled: (enabled: boolean) => void;
  selectedBgm: string;
  setSelectedBgm: (bgm: string) => void;
  bgmVolume: number;
  setBgmVolume: (volume: number) => void;
  onResetAudio: () => void;
  toggleBgm?: () => void;
  isAudioInitialized?: boolean;
}

const SoundSettingsPanel: React.FC<SoundSettingsPanelProps> = ({
  countSoundLevel,
  toggleCountSoundLevel,
  bgmEnabled,
  setBgmEnabled,
  selectedBgm,
  setSelectedBgm,
  bgmVolume,
  setBgmVolume,
  onResetAudio,
  toggleBgm,
  isAudioInitialized = true,
}) => {
  const { t } = useLanguage();

  return (
    <div
      className="w-full max-w-[340px] bg-white rounded-2xl shadow-lg p-6 flex flex-col gap-5 items-center mx-auto"
    >
      <h3 className="text-lg font-bold text-[#3a4664] text-center mb-2 tracking-tight">{t('sound_settings.title')}</h3>
      <div className="flex items-center gap-4 w-full justify-center">
        <span className="text-xs text-[#3a4664] min-w-[48px] sm:min-w-[60px] text-right font-medium">{t('sound_settings.count_sound')}</span>
        <button
          onClick={toggleCountSoundLevel}
          className={`p-1.5 sm:p-2 rounded-lg ${countSoundLevel === 1 ? 'bg-primary text-white' : 'bg-gray-200 text-[#3a4664]'} border-none ml-1 sm:ml-2`}
          aria-label={t('sound_settings.toggle_count_sound')}
        >
          {countSoundLevel === 1 ? <Volume size={16} /> : <VolumeX size={16} />}
        </button>
        <span className="text-xs text-[#3a4664] min-w-[28px] sm:min-w-[40px] text-right font-medium ml-1 sm:ml-2">432HzBGM</span>
        <div className="flex flex-col items-start ml-2">
          <label className="flex items-center mb-1 text-xs">
            <input
              type="radio"
              name="bgm"
              value="1"
              checked={selectedBgm === '1'}
              onChange={e => setSelectedBgm(e.target.value)}
              className="accent-primary w-3 h-3 sm:w-4 sm:h-4 mr-1"
            />
            1
          </label>
          <label className="flex items-center text-xs">
            <input
              type="radio"
              name="bgm"
              value="2"
              checked={selectedBgm === '2'}
              onChange={e => setSelectedBgm(e.target.value)}
              className="accent-primary w-3 h-3 sm:w-4 sm:h-4 mr-1"
            />
            2
          </label>
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-4 w-full justify-center flex-wrap">
        <span className="text-xs text-[#3a4664] min-w-[28px] sm:min-w-[40px] text-right font-medium">{t('sound_settings.play')}</span>
        <button
          onClick={() => {
            console.log('SoundSettingsPanel BGM button clicked, bgmEnabled:', bgmEnabled);
            if (toggleBgm) {
              toggleBgm();
            } else {
              setBgmEnabled(!bgmEnabled);
            }
          }}
          className={`p-1.5 sm:p-2 rounded-lg ${bgmEnabled ? 'bg-primary text-white' : 'bg-gray-200 text-[#3a4664]'} border-none ml-1 sm:ml-2`}
          aria-label={t('sound_settings.toggle_bgm')}
          disabled={!isAudioInitialized}
        >
          {bgmEnabled ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <Music size={16} color="#3a4664" className="ml-1 sm:ml-2" />
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={bgmVolume}
          onChange={e => setBgmVolume(parseFloat(e.target.value))}
          className="flex-1 accent-primary ml-1 sm:ml-2"
          style={{ maxWidth: 90, minWidth: 50 }}
        />
      </div>
      <button
        onClick={onResetAudio}
        className="w-full mt-3 py-3 bg-gray-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-lg"
      >
        <RotateCcw size={20} /> {t('sound_settings.reset')}
      </button>
    </div>
  );
};

export default SoundSettingsPanel; 