import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // ----------------------------------------------------------
  // Site public
  // ----------------------------------------------------------

  {
    path: '',

    loadComponent: () =>
      import(
        './layouts/public-layout/public-layout.component'
      ).then(component =>
        component.PublicLayoutComponent
      ),

    children: [
      {
        path: '',
        pathMatch: 'full',

        data: {
          seo: {
            title:
              'Abdelkader SNIHA — Software Engineer | Portfolio',
            description:
              'Portfolio of Abdelkader SNIHA, a software engineer based in Tunis: Angular and Spring Boot projects, DevSecOps, cloud and AI, services, and resume.',
            path: '/',
            type: 'profile',
            breadcrumb: [{ name: 'Home', path: '/' }]
          }
        },

        loadComponent: () =>
          import(
            './features/portfolio/pages/home/home.component'
          ).then(component =>
            component.HomeComponent
          )
      },

      {
        path: 'projects',

        data: {
          seo: {
            title: 'Projects — Abdelkader SNIHA',
            description:
              'Explore projects by Abdelkader SNIHA: Angular web applications, Spring Boot APIs, DevSecOps, cloud, and artificial intelligence.',
            path: '/projects',
            breadcrumb: [
              { name: 'Home', path: '/' },
              { name: 'Projects', path: '/projects' }
            ]
          }
        },

        loadComponent: () =>
          import(
            './features/portfolio/pages/projects/projects.component'
          ).then(component =>
            component.ProjectsComponent
          )
      },

      {
        path: 'projects/:slug',

        data: {
          seo: {
            title: 'Project — Abdelkader SNIHA',
            description:
              'A project by Abdelkader SNIHA, software engineer: technologies, role, and results.',
            path: '/projects',
            type: 'article',
            breadcrumb: [
              { name: 'Home', path: '/' },
              { name: 'Projects', path: '/projects' }
            ]
          }
        },

        loadComponent: () =>
          import(
            './features/portfolio/pages/project-detail/project-detail.component'
          ).then(component =>
            component.ProjectDetailComponent
          )
      },

      {
        path: 'timeline',

        data: {
          seo: {
            title: 'Experience — Abdelkader SNIHA',
            description:
              'Professional experience and education of Abdelkader SNIHA, software engineer.',
            path: '/timeline',
            robots: 'noindex, follow',
            breadcrumb: [
              { name: 'Home', path: '/' },
              { name: 'Experience', path: '/timeline' }
            ]
          }
        },

        loadComponent: () =>
          import(
            './features/portfolio/pages/timeline/timeline.component'
          ).then(component =>
            component.TimelineComponent
          )
      },

      {
        path: 'skills',

        data: {
          seo: {
            title: 'Skills — Abdelkader SNIHA',
            description:
              'Technical skills of Abdelkader SNIHA: Angular, TypeScript, Spring Boot, DevSecOps, cloud, and artificial intelligence.',
            path: '/skills',
            robots: 'noindex, follow',
            breadcrumb: [
              { name: 'Home', path: '/' },
              { name: 'Skills', path: '/skills' }
            ]
          }
        },

        loadComponent: () =>
          import(
            './features/portfolio/pages/skills/skills.component'
          ).then(component =>
            component.SkillsComponent
          )
      },

      {
        path: 'technologies',

        data: {
          seo: {
            title: 'Technologies — Abdelkader SNIHA',
            description:
              'Technologies and tools used by Abdelkader SNIHA.',
            path: '/technologies',
            robots: 'noindex, follow',
            breadcrumb: [
              { name: 'Home', path: '/' },
              { name: 'Technologies', path: '/technologies' }
            ]
          }
        },

        loadComponent: () =>
          import(
            './features/portfolio/pages/technologies/technologies.component'
          ).then(component =>
            component.TechnologiesComponent
          )
      },

      {
        path: 'services',

        data: {
          seo: {
            title:
              'Web & Software Development Services — Abdelkader SNIHA',
            description:
              'Services by Abdelkader SNIHA: Angular web application development, Spring Boot APIs and back-end, DevSecOps, cloud, and technical consulting.',
            path: '/services',
            breadcrumb: [
              { name: 'Home', path: '/' },
              { name: 'Services', path: '/services' }
            ]
          }
        },

        loadComponent: () =>
          import(
            './features/portfolio/pages/services/services.component'
          ).then(component =>
            component.ServicesComponent
          )
      },

      {
        path: 'cv',

        data: {
          seo: {
            title:
              'Resume — Abdelkader SNIHA, Software Engineer',
            description:
              'View and download the resume of Abdelkader SNIHA, software engineer: experience, education, skills, and contact details.',
            path: '/cv',
            breadcrumb: [
              { name: 'Home', path: '/' },
              { name: 'Resume', path: '/cv' }
            ]
          }
        },

        loadComponent: () =>
          import(
            './features/portfolio/pages/cv/cv.component'
          ).then(component =>
            component.CvComponent
          )
      },

      {
        path: 'design-system',

        data: {
          seo: {
            title: 'Design system — Abdelkader SNIHA',
            description:
              'Internal design system documentation for the portfolio.',
            path: '/design-system',
            robots: 'noindex, nofollow',
            breadcrumb: [
              { name: 'Home', path: '/' },
              { name: 'Design system', path: '/design-system' }
            ]
          }
        },

        loadComponent: () =>
          import(
            './features/design-system/design-system.component'
          ).then(component =>
            component.DesignSystemComponent
          )
      },

      {
        path: 'forbidden',

        data: {
          seo: {
            title: 'Access denied — Abdelkader SNIHA',
            description: 'Access denied.',
            path: '/forbidden',
            robots: 'noindex, nofollow',
            breadcrumb: [
              { name: 'Home', path: '/' },
              { name: 'Access denied', path: '/forbidden' }
            ]
          }
        },

        loadComponent: () =>
          import(
            './features/access/forbidden.component'
          ).then(component =>
            component.ForbiddenComponent
          )
      }
    ]
  },

  // ----------------------------------------------------------
  // Administration
  // ----------------------------------------------------------

  {
    path: 'admin',

    canActivate: [authGuard],

    data: {
      roles: ['ADMIN'],

      seo: {
        title: 'Administration — Abdelkader SNIHA',
        description: 'Private portfolio administration area.',
        path: '/admin',
        robots: 'noindex, nofollow',
        breadcrumb: [{ name: 'Administration', path: '/admin' }]
      }
    },

    loadComponent: () =>
      import(
        './layouts/admin-layout/admin-layout.component'
      ).then(component =>
        component.AdminLayoutComponent
      ),

    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },

      {
        path: 'dashboard',

        loadComponent: () =>
          import(
            './features/admin/dashboard/dashboard.component'
          ).then(component =>
            component.DashboardComponent
          )
      },

      {
        path: 'about',

        loadComponent: () =>
          import(
            './features/admin/about/about-admin.component'
          ).then(component =>
            component.AboutAdminComponent
          )
      },

      {
        path: 'cv',

        loadComponent: () =>
          import(
            './features/admin/cv/cv-admin.component'
          ).then(component =>
            component.CvAdminComponent
          )
      },

      {
        path: 'timeline',

        loadComponent: () =>
          import(
            './features/admin/timeline/timeline-admin.component'
          ).then(component =>
            component.TimelineAdminComponent
          )
      },

      {
        path: 'technologies',

        loadComponent: () =>
          import(
            './features/admin/technologies/technologies-admin.component'
          ).then(component =>
            component.TechnologiesAdminComponent
          )
      },

      {
        path: 'skills',

        loadComponent: () =>
          import(
            './features/admin/skills/skills-admin.component'
          ).then(component =>
            component.SkillsAdminComponent
          )
      },

      {
        path: 'categories',

        loadComponent: () =>
          import(
            './features/admin/categories/categories-admin.component'
          ).then(component =>
            component.CategoriesAdminComponent
          )
      },

      {
        path: 'services',

        loadComponent: () =>
          import(
            './features/admin/services/services-admin.component'
          ).then(component =>
            component.ServicesAdminComponent
          )
      },

      {
        path: 'projects',

        loadComponent: () =>
          import(
            './features/admin/projects/projects-admin.component'
          ).then(component =>
            component.ProjectsAdminComponent
          )
      },

      {
        path: 'projects/new',

        loadComponent: () =>
          import(
            './features/admin/project-form/project-form.component'
          ).then(component =>
            component.ProjectFormComponent
          )
      },

      {
        path: 'projects/:id/edit',

        loadComponent: () =>
          import(
            './features/admin/project-form/project-form.component'
          ).then(component =>
            component.ProjectFormComponent
          )
      },

      {
        path: 'reviews',

        loadComponent: () =>
          import(
            './features/admin/reviews/reviews-admin.component'
          ).then(component =>
            component.ReviewsAdminComponent
          )
      },

      {
        path: 'messages',

        loadComponent: () =>
          import(
            './features/admin/messages/messages-admin.component'
          ).then(component =>
            component.MessagesAdminComponent
          )
      },

      {
        path: 'traffic',

        loadComponent: () =>
          import(
            './features/admin/traffic/traffic-admin.component'
          ).then(component =>
            component.TrafficAdminComponent
          )
      }
    ]
  },

  {
    path: '**',
    redirectTo: ''
  }
];
