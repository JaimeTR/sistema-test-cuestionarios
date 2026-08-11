import { Router, Request, Response } from 'express';
import { prisma } from '../prisma';
import {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
  getAuthUser,
  AuthedRequest
} from '../auth';

export const authRouter = Router();

// POST /api/auth/register — Crear cuenta (admin o investigador)
authRouter.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name, role, organization_name, organization_slug } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, contraseña y nombre son obligatorios' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
    }

    const existing = await prisma.user.findUnique({ where: { email: String(email).toLowerCase() } });
    if (existing) {
      return res.status(400).json({ error: 'Ya existe un usuario registrado con este email' });
    }

    // Primera cuenta registrada => ADMIN de una organización nueva
    // Cuentas siguientes => RESEARCHER de la misma organización (invitado)
    const userCount = await prisma.user.count();
    const userRole = userCount === 0 ? 'ADMIN' : (role === 'ADMIN' ? 'RESEARCHER' : role || 'RESEARCHER');

    let organizationId = req.body.organization_id;
    if (!organizationId) {
      const slug = (organization_slug || 'organizacion-' + Date.now()).toLowerCase().replace(/[^a-z0-9-]/g, '-');
      const org = await prisma.organization.create({
        data: {
          name: organization_name || 'Nueva Organización',
          slug,
          description: 'Organización creada durante el registro'
        }
      });
      organizationId = org.id;
    } else {
      const org = await prisma.organization.findUnique({ where: { id: organizationId } });
      if (!org) {
        return res.status(404).json({ error: 'Organización no encontrada' });
      }
    }

    const user = await prisma.user.create({
      data: {
        email: String(email).toLowerCase(),
        passwordHash: await hashPassword(password),
        name,
        role: userRole,
        organizationId
      }
    });

    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId
      }
    });
  } catch (err) {
    console.error('Error en registro:', err);
    res.status(500).json({ error: 'Error al crear la cuenta' });
  }
});

// POST /api/auth/login
authRouter.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son obligatorios' });
    }

    const user = await prisma.user.findUnique({ where: { email: String(email).toLowerCase() } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'La cuenta está desactivada. Contacte al administrador' });
    }

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId
    });

    const org = await prisma.organization.findUnique({ where: { id: user.organizationId } });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
        organization: org
      }
    });
  } catch (err) {
    console.error('Error en login:', err);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

// GET /api/auth/me — Datos del usuario autenticado
authRouter.get('/me', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = await getAuthUser(req.user!.id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({ user });
  } catch (err) {
    console.error('Error obteniendo usuario:', err);
    res.status(500).json({ error: 'Error al obtener el usuario' });
  }
});

// PUT /api/auth/me/password — Cambiar contraseña
authRouter.put('/me/password', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Contraseña actual y nueva son obligatorias' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user || !(await verifyPassword(current_password, user.passwordHash))) {
      return res.status(400).json({ error: 'La contraseña actual es incorrecta' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(new_password) }
    });

    res.json({ message: 'Contraseña actualizada con éxito' });
  } catch (err) {
    console.error('Error cambiando contraseña:', err);
    res.status(500).json({ error: 'Error al cambiar la contraseña' });
  }
});
