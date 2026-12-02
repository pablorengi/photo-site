import { defineArrayMember, defineField, defineType } from 'sanity';

/** A series of photos, shown on /projects and at /projects/<slug>. */
export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      description: 'The project page is served at /projects/<slug>.',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'year',
      title: 'Year',
      type: 'string',
      description: 'Shown next to the title, e.g. "1958" or "2019–2023".',
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 5,
      description: 'Introduces the project at the top of its page.',
    }),
    defineField({
      name: 'photos',
      title: 'Photos',
      type: 'array',
      description: 'Shown on the project page in this order. A photo can be in several projects.',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'photo' }] })],
      validation: (rule) => rule.required().min(1).unique(),
    }),
    defineField({
      name: 'coverImage',
      title: 'Cover image',
      type: 'image',
      description: 'Shown on the projects page. Leave empty to use the first photo.',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text',
          type: 'string',
          description: 'Describe the image for screen readers.',
        }),
      ],
    }),
  ],
  preview: {
    select: { title: 'title', year: 'year', cover: 'coverImage', firstPhoto: 'photos.0.image' },
    prepare: ({ title, year, cover, firstPhoto }) => ({
      title,
      subtitle: year,
      media: cover ?? firstPhoto,
    }),
  },
});
