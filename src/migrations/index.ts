import * as migration_20261223_181830_initial from './20261223_181830_initial';
import * as migration_20261223_184930_messages from './20261223_184930_messages';
import * as migration_20261225_054154_story from './20261225_054154_story';
import * as migration_20261225_070125_library from './20261225_070125_library';
import * as migration_20261226_052845_lessons from './20261226_052845_lessons';
import * as migration_20261226_055000_ideas from './20261226_055000_ideas';
import * as migration_20261226_055013_ideas_topic from './20261226_055013_ideas_topic';
import * as migration_20261226_102611_research_notes from './20261226_102611_research_notes';
import * as migration_20261226_104304_research_kind from './20261226_104304_research_kind';
import * as migration_20261226_112424_working_together from './20261226_112424_working_together';
import * as migration_20261226_120952_no_email from './20261226_120952_no_email';
import * as migration_20261226_121205_message_phone from './20261226_121205_message_phone';

export const migrations = [
  {
    up: migration_20261223_181830_initial.up,
    down: migration_20261223_181830_initial.down,
    name: '20261223_181830_initial',
  },
  {
    up: migration_20261223_184930_messages.up,
    down: migration_20261223_184930_messages.down,
    name: '20261223_184930_messages',
  },
  {
    up: migration_20261225_054154_story.up,
    down: migration_20261225_054154_story.down,
    name: '20261225_054154_story',
  },
  {
    up: migration_20261225_070125_library.up,
    down: migration_20261225_070125_library.down,
    name: '20261225_070125_library',
  },
  {
    up: migration_20261226_052845_lessons.up,
    down: migration_20261226_052845_lessons.down,
    name: '20261226_052845_lessons',
  },
  {
    up: migration_20261226_055000_ideas.up,
    down: migration_20261226_055000_ideas.down,
    name: '20261226_055000_ideas',
  },
  {
    up: migration_20261226_055013_ideas_topic.up,
    down: migration_20261226_055013_ideas_topic.down,
    name: '20261226_055013_ideas_topic',
  },
  {
    up: migration_20261226_102611_research_notes.up,
    down: migration_20261226_102611_research_notes.down,
    name: '20261226_102611_research_notes',
  },
  {
    up: migration_20261226_104304_research_kind.up,
    down: migration_20261226_104304_research_kind.down,
    name: '20261226_104304_research_kind',
  },
  {
    up: migration_20261226_112424_working_together.up,
    down: migration_20261226_112424_working_together.down,
    name: '20261226_112424_working_together',
  },
  {
    up: migration_20261226_120952_no_email.up,
    down: migration_20261226_120952_no_email.down,
    name: '20261226_120952_no_email',
  },
  {
    up: migration_20261226_121205_message_phone.up,
    down: migration_20261226_121205_message_phone.down,
    name: '20261226_121205_message_phone'
  },
];
