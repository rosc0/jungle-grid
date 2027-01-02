import { useState } from 'react';
import { useSectionMarker } from '../../hooks/useSectionMarker';
import type { DrumEngine } from '../../audio/DrumEngine';
import { MAX_ENTRIES, MAX_NAME_LENGTH, MAX_PARTS, MAX_TIMES } from '../../constants/limits';
import type { EditSong } from '../../hooks/useSong';
import { createId } from '../../lib/createId';
import { activePart } from '../../lib/song';
import type { Song } from '../../types/sequencer';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import styles from './SongPanel.module.css';

interface SongPanelProps {
  engine: DrumEngine;
  song: Song;
  isPlaying: boolean;
  isSongMode: boolean;
  onSongModeChange: (isSongMode: boolean) => void;
  onSelectPart: (partId: string) => void;
  edit: EditSong;
}

/** Make several parts, then line them up into a whole tune. */
const SongPanel = ({
  engine,
  song,
  isPlaying,
  isSongMode,
  onSongModeChange,
  onSelectPart,
  edit,
}: SongPanelProps) => {
  const { parts, order } = song;
  const active = activePart(song);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = order.find(({ id }) => id === selectedId);
  const nameOf = (partId: string) => parts.find(({ id }) => id === partId)?.name || 'Part';

  const partTabs = useSectionMarker(engine, isPlaying, ({ partId }) =>
    parts.findIndex(({ id }) => id === partId)
  );
  const blocks = useSectionMarker(engine, isPlaying && isSongMode, ({ section }) => section);

  return (
    <div className={styles.song}>
      <div className={styles.line}>
        <div ref={partTabs} className={styles.parts} role='group' aria-label='Part to edit'>
          {parts.map(({ id, name }) => (
            <Button
              key={id}
              className={styles.block}
              pressed={id === active.id}
              onClick={() => onSelectPart(id)}
            >
              {name || 'Part'}
            </Button>
          ))}
        </div>
        <Button
          disabled={parts.length >= MAX_PARTS}
          title='Copy this part, ready for a variation'
          onClick={() => edit({ type: 'addPart', partId: createId(), entryId: createId() })}
        >
          <Icon name='plus' size={12} />
          New part
        </Button>
        {parts.length > 1 && (
          <>
            <input
              className={styles.name}
              aria-label='Part name'
              value={active.name}
              maxLength={MAX_NAME_LENGTH}
              autoComplete='off'
              onChange={(event) =>
                edit({ type: 'renamePart', name: event.target.value }, `name-${active.id}`)
              }
            />
            <Button onClick={() => edit({ type: 'removePart' })}>Delete part</Button>
          </>
        )}
      </div>

      {parts.length > 1 && (
        <div className={styles.line}>
          <div className={styles.parts} role='group' aria-label='What Play plays'>
            <Button pressed={!isSongMode} onClick={() => onSongModeChange(false)}>
              Loop part
            </Button>
            <Button pressed={isSongMode} onClick={() => onSongModeChange(true)}>
              Play song
            </Button>
          </div>

          <div ref={blocks} className={styles.order} role='group' aria-label='Song order'>
            {order.map(({ id, partId, times }) => (
              <Button
                key={id}
                className={styles.block}
                pressed={id === selectedId}
                title='Repeat, move or remove'
                onClick={() => {
                  setSelectedId(id === selectedId ? null : id);
                  onSelectPart(partId);
                }}
              >
                {nameOf(partId)}
                {times > 1 && <span className={styles.times}>×{times}</span>}
              </Button>
            ))}
          </div>
          <Button
            disabled={order.length >= MAX_ENTRIES}
            title='Put this part at the end of the song'
            onClick={() => edit({ type: 'addEntry', entryId: createId() })}
          >
            <Icon name='plus' size={12} />
            Add {active.name || 'part'}
          </Button>

          {selected && (
            <div className={styles.tools} role='group' aria-label={`${nameOf(selected.partId)} block`}>
              <Button
                aria-label='Repeat less'
                disabled={selected.times <= 1}
                onClick={() =>
                  edit({ type: 'setTimes', entryId: selected.id, times: selected.times - 1 })
                }
              >
                <Icon name='minus' size={12} />
              </Button>
              <span className={styles.count}>
                {selected.times === 1 ? 'Once' : `${selected.times} times`}
              </span>
              <Button
                aria-label='Repeat more'
                disabled={selected.times >= MAX_TIMES}
                onClick={() =>
                  edit({ type: 'setTimes', entryId: selected.id, times: selected.times + 1 })
                }
              >
                <Icon name='plus' size={12} />
              </Button>
              <Button
                disabled={order[0] === selected}
                onClick={() => edit({ type: 'moveEntry', entryId: selected.id, by: -1 })}
              >
                Earlier
              </Button>
              <Button
                disabled={order[order.length - 1] === selected}
                onClick={() => edit({ type: 'moveEntry', entryId: selected.id, by: 1 })}
              >
                Later
              </Button>
              <Button
                disabled={order.length <= 1}
                onClick={() => edit({ type: 'removeEntry', entryId: selected.id })}
              >
                Remove
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SongPanel;
