// Base de datos local
let database = {
    teachers: [],
    subjects: [],
    grades: [],
    schedules: [],
    nextId: {
        teachers: 1,
        subjects: 1,
        grades: 1,
        schedules: 1
    }
};

// Variables de estado
let currentScheduleId = null;
let currentClassIndex = null;
let currentTeacherForRestrictions = null;

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    loadDatabase();
    setupEventListeners();
    renderAllLists();
    updateConflictsBadge();
    updateGradeSelectors();
    updateTeacherSelectors();
    updateSubjectSelectors();
});

// Función para cargar datos
function loadDatabase() {
    const savedData = localStorage.getItem('schoolScheduleDB');
    if (savedData) {
        try {
            const parsedData = JSON.parse(savedData);
            
            if (parsedData.teachers && parsedData.subjects && parsedData.grades && parsedData.schedules) {
                database = parsedData;
                console.log('Datos cargados correctamente');
                
                if (!database.nextId) {
                    database.nextId = {
                        teachers: getNextId(database.teachers),
                        subjects: getNextId(database.subjects),
                        grades: getNextId(database.grades),
                        schedules: getNextId(database.schedules)
                    };
                }
            } else {
                console.warn('Estructura de datos inválida, usando valores por defecto');
                initializeSampleData();
            }
        } catch (error) {
            console.error('Error al cargar datos:', error);
            initializeSampleData();
        }
    } else {
        initializeSampleData();
    }
}

function getNextId(items) {
    return items.length > 0 ? Math.max(...items.map(item => item.id)) + 1 : 1;
}

function initializeSampleData() {
    database = {
        teachers: [
            {
                id: 1,
                name: "Juan Pérez",
                restrictions: [
                    { day: "Lunes", time: "7:00-8:00" },
                    { day: "Martes", time: "12:00-13:00" }
                ]
            },
            {
                id: 2,
                name: "María García",
                restrictions: []
            },
            {
                id: 3,
                name: "Carlos Ruiz",
                restrictions: []
            }
        ],
        subjects: [
            { 
                id: 1, 
                name: "Matemáticas", 
                teacherIds: [1, 2] // Múltiples maestros para la misma materia
            },
            { 
                id: 2, 
                name: "Historia", 
                teacherIds: [2] 
            },
            { 
                id: 3, 
                name: "Ciencias", 
                teacherIds: [1, 3] // Múltiples maestros
            }
        ],
        grades: [
            { id: 1, name: "1° Primaria A" },
            { id: 2, name: "2° Primaria B" }
        ],
        schedules: [
            {
                id: 1,
                name: "1° Primaria A",
                gradeId: 1,
                advisorId: 1,
                classes: [
                    {
                        day: "Lunes",
                        time: "8:00-9:00",
                        subject: "Matemáticas",
                        teacher: "Juan Pérez",
                        room: "A-101"
                    }
                ]
            }
        ],
        nextId: {
            teachers: 4,
            subjects: 4,
            grades: 3,
            schedules: 2
        }
    };
    saveDatabase();
}

// Función para guardar datos
function saveDatabase() {
    try {
        localStorage.setItem('schoolScheduleDB', JSON.stringify(database));
        console.log('Datos guardados correctamente');
        updateConflictsBadge();
        updateGradeSelectors();
        updateTeacherSelectors();
        updateSubjectSelectors();
        return true;
    } catch (error) {
        console.error('Error al guardar datos:', error);
        showAlert('Error al guardar los cambios. Por favor intenta nuevamente.', 'error');
        return false;
    }
}

// Configuración de event listeners
function setupEventListeners() {
    // Menú lateral
    document.querySelector('.toggle-btn').addEventListener('click', toggleSidebar);
    document.querySelector('.mobile-menu-btn').addEventListener('click', toggleMobileMenu);
    
    // Navegación por pestañas
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            switchTab(tabName);
        });
    });

    // Formularios
    document.getElementById('new-teacher-form').addEventListener('submit', handleTeacherFormSubmit);
    document.getElementById('new-subject-form').addEventListener('submit', handleSubjectFormSubmit);
    document.getElementById('new-grade-form').addEventListener('submit', handleGradeFormSubmit);
    document.getElementById('new-schedule-form').addEventListener('submit', handleScheduleFormSubmit);
    document.getElementById('add-restriction-form').addEventListener('submit', handleRestrictionFormSubmit);
    document.getElementById('class-form').addEventListener('submit', handleClassFormSubmit);

    // Botones de importación
    document.getElementById('btn-import-teachers').addEventListener('click', importTeachers);
    document.getElementById('btn-import-subjects').addEventListener('click', importSubjects);
    document.getElementById('btn-import-grades').addEventListener('click', importGrades);

    // Descarga de plantillas
    document.getElementById('download-teachers-template').addEventListener('click', downloadTeachersTemplate);
    document.getElementById('download-subjects-template').addEventListener('click', downloadSubjectsTemplate);
    document.getElementById('download-grades-template').addEventListener('click', downloadGradesTemplate);

    // Conflictos
    document.getElementById('check-all-conflicts').addEventListener('click', checkAllConflicts);

    // Modales
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', closeModal);
    });
    document.getElementById('delete-class-btn').addEventListener('click', deleteCurrentClass);
    document.getElementById('class-modal').addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });
    
    // Botones de generación de PDF
    document.getElementById('generate-pdf-btn').addEventListener('click', generateCustomPDF);
    document.getElementById('generate-teacher-pdf-btn').addEventListener('click', function() {
        const teacherSelect = document.getElementById('teacher-select');
        if (teacherSelect.value) {
            generateTeacherPDF(parseInt(teacherSelect.value));
        } else {
            showAlert('Por favor seleccione un maestro primero', 'error');
        }
    });

    // Eventos para validación en tiempo real
    document.getElementById('class-subject').addEventListener('change', validateClassConflicts);
    document.getElementById('class-teacher').addEventListener('change', validateClassConflicts);
    document.getElementById('class-day').addEventListener('change', validateClassConflicts);
    document.getElementById('class-time').addEventListener('change', validateClassConflicts);
    
    // Event listener para el selector de maestros
  document.getElementById('teacher-select').addEventListener('change', function() {
    if (this.value) {
        renderTeacherSchedule(parseInt(this.value));
    } else {
        document.getElementById('teacher-schedule-viewer').style.display = 'none';
    }
    });
}

// Funciones del menú lateral
function toggleSidebar() {
    document.querySelector('.sidebar').classList.toggle('collapsed');
}

function toggleMobileMenu() {
    document.querySelector('.sidebar').classList.toggle('show');
}

// Funciones para manejar formularios
function handleTeacherFormSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('teacher-name').value.trim();
    if (!name) {
        showAlert('Por favor ingrese un nombre válido', 'error');
        return;
    }

    const newTeacher = addTeacher(name);
    if (newTeacher) {
        this.reset();
        showAlert('Maestro agregado correctamente', 'success');
    }
}

function handleSubjectFormSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('subject-name').value.trim();
    const teacherId = parseInt(document.getElementById('subject-teacher').value);

    if (!name) {
        showAlert('Por favor ingrese un nombre válido para la materia', 'error');
        return;
    }

    if (isNaN(teacherId)) {
        showAlert('Por favor seleccione al menos un maestro', 'error');
        return;
    }

    // Verificar si la materia ya existe
    const existingSubjectIndex = database.subjects.findIndex(
        s => s.name.toLowerCase() === name.toLowerCase()
    );

    if (existingSubjectIndex >= 0) {
        // Materia existe - agregar maestro si no está ya asignado
        if (!database.subjects[existingSubjectIndex].teacherIds.includes(teacherId)) {
            database.subjects[existingSubjectIndex].teacherIds.push(teacherId);
            saveDatabase();
            renderSubjectsList();
            showAlert('Maestro agregado a la materia existente', 'success');
        } else {
            showAlert('Este maestro ya está asignado a esta materia', 'warning');
        }
    } else {
        // Materia nueva - crear
        const newSubject = {
            id: database.nextId.subjects++,
            name: name,
            teacherIds: [teacherId]
        };
        
        database.subjects.push(newSubject);
        saveDatabase();
        renderSubjectsList();
        showAlert('Materia agregada correctamente', 'success');
    }

    this.reset();
}

function handleGradeFormSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('grade-name').value.trim();
    if (!name) {
        showAlert('Por favor ingrese un nombre válido', 'error');
        return;
    }

    const newGrade = addGrade(name);
    if (newGrade) {
        this.reset();
        showAlert('Grado/grupo agregado correctamente', 'success');
    }
}

function handleScheduleFormSubmit(e) {
    e.preventDefault();
    
    const gradeId = parseInt(document.getElementById('schedule-grade').value);
    const advisorId = parseInt(document.getElementById('schedule-advisor').value);
    const isEdit = !!currentScheduleId;

    if (isNaN(gradeId)) {
        showAlert('Por favor seleccione un grado/grupo', 'error');
        return;
    }

    if (isNaN(advisorId)) {
        showAlert('Por favor seleccione un asesor', 'error');
        return;
    }

    try {
        if (isEdit) {
            const scheduleIndex = database.schedules.findIndex(s => s.id === currentScheduleId);
            if (scheduleIndex !== -1) {
                const grade = database.grades.find(g => g.id === gradeId);
                database.schedules[scheduleIndex].name = grade.name;
                database.schedules[scheduleIndex].gradeId = gradeId;
                database.schedules[scheduleIndex].advisorId = advisorId;
                
                if (saveDatabase()) {
                    renderSchedulesList();
                    this.reset();
                    showAlert('Horario actualizado correctamente', 'success');
                    document.getElementById('schedule-viewer').style.display = 'none';
                    currentScheduleId = null;
                }
            }
        } else {
            addSchedule(gradeId, advisorId);
            this.reset();
            showAlert('Horario creado correctamente', 'success');
        }
    } catch (error) {
        console.error('Error al guardar horario:', error);
        showAlert(`Error: ${error.message}`, 'error');
    }
}

function handleRestrictionFormSubmit(e) {
    e.preventDefault();
    const teacherId = parseInt(document.getElementById('restriction-teacher-id').value);
    const day = document.getElementById('restriction-day').value;
    const time = document.getElementById('restriction-time').value;
    
    if (addTeacherRestriction(teacherId, day, time)) {
        renderRestrictionsList(teacherId);
        this.reset();
        showAlert('Restricción agregada correctamente', 'success');
    }
}

// Función principal de validación del formulario
function handleClassFormSubmit(e) {
    e.preventDefault();
    
    // Obtener valores con validación estricta
    const subject = getValidSelectValue('class-subject', 'materia');
    const teacher = getValidSelectValue('class-teacher', 'maestro');
    const room = document.getElementById('class-room').value.trim();
    const day = getValidSelectValue('class-day', 'día');
    const time = getValidSelectValue('class-time', 'horario');
    
    // Validar todos los campos
    if (!subject || !teacher || !room || !day || !time) return;
    
    // Verificar si el maestro puede impartir esta materia
    if (!validateTeacherForSubject(teacher, subject)) {
        showAlert('Este maestro no está asignado a esta materia', 'error');
        return;
    }

    // Si todo es válido, proceder
    if (addClassToSchedule(currentScheduleId, day, time, subject, teacher, room)) {
        renderScheduleView(currentScheduleId);
        closeModal();
        showAlert('Clase agregada correctamente', 'success');
    }
}

// Función auxiliar para obtener valores válidos de selects
function getValidSelectValue(selectId, fieldName) {
    const select = document.getElementById(selectId);
    const value = select.value;
    
    if (!value || value.includes("Seleccionar")) {
        showAlert(`Por favor seleccione un ${fieldName} válido`, 'error');
        select.focus();
        return null;
    }
    
    return value;
}

// Validar que el maestro esté asignado a la materia
function validateTeacherForSubject(teacherName, subjectName) {
    const subject = database.subjects.find(s => s.name === subjectName);
    if (!subject) return false;
    
    const teacher = database.teachers.find(t => t.name === teacherName);
    if (!teacher) return false;
    
    return subject.teacherIds.includes(teacher.id);
}
// Funciones CRUD para maestros
function addTeacher(name) {
    if (!name || typeof name !== 'string' || name.trim() === '') {
        console.error('Nombre de maestro no válido');
        return null;
    }

    const trimmedName = name.trim();
    const exists = database.teachers.some(
        t => t.name.toLowerCase() === trimmedName.toLowerCase()
    );
    
    if (exists) {
        showAlert(`El maestro "${trimmedName}" ya existe`, 'error');
        return null;
    }

    const newTeacher = {
        id: database.nextId.teachers++,
        name: trimmedName,
        restrictions: []
    };
    
    database.teachers.push(newTeacher);
    saveDatabase();
    renderTeachersList();
    return newTeacher;
}

function deleteTeacher(id) {
    const assignedSubjects = database.subjects.filter(s => 
        s.teacherIds && s.teacherIds.includes(id)
    );
    
    if (assignedSubjects.length > 0) {
        showAlert('No se puede eliminar el maestro porque está asignado a una o más materias', 'error');
        return false;
    }

    database.teachers = database.teachers.filter(t => t.id !== id);
    
    // Eliminar al maestro de las materias donde esté asignado
    database.subjects.forEach(subject => {
        if (subject.teacherIds) {
            subject.teacherIds = subject.teacherIds.filter(teacherId => teacherId !== id);
        }
    });
    
    saveDatabase();
    renderTeachersList();
    renderSubjectsList();
    return true;
}

// Funciones CRUD para materias
function addSubject(name, teacherIds) {
    const trimmedName = name.trim();
    
    const exists = database.subjects.some(
        s => s.name.toLowerCase() === trimmedName.toLowerCase()
    );
    
    if (exists) {
        showAlert(`La materia "${trimmedName}" ya existe`, 'error');
        return null;
    }

    // Validar que los maestros existan
    const validTeacherIds = Array.isArray(teacherIds) 
        ? teacherIds.filter(id => database.teachers.some(t => t.id === id))
        : [teacherIds].filter(id => database.teachers.some(t => t.id === id));

    if (validTeacherIds.length === 0) {
        showAlert('Debe asignar al menos un maestro válido', 'error');
        return null;
    }

    const newSubject = {
        id: database.nextId.subjects++,
        name: trimmedName,
        teacherIds: validTeacherIds
    };
    
    database.subjects.push(newSubject);
    saveDatabase();
    renderSubjectsList();
    return newSubject;
}

function deleteSubject(id) {
    const assignedClasses = database.schedules.some(
        s => s.classes.some(c => 
            database.subjects.find(sub => sub.id === id && sub.name === c.subject)
        )
    );
    
    if (assignedClasses) {
        showAlert('No se puede eliminar la materia porque está asignada a uno o más horarios', 'error');
        return false;
    }

    database.subjects = database.subjects.filter(s => s.id !== id);
    saveDatabase();
    renderSubjectsList();
    return true;
}

// Funciones CRUD para grados/grupos
function addGrade(name) {
    const trimmedName = name.trim();
    
    const exists = database.grades.some(
        g => g.name.toLowerCase() === trimmedName.toLowerCase()
    );
    
    if (exists) {
        showAlert(`El grado/grupo "${trimmedName}" ya existe`, 'error');
        return null;
    }

    const newGrade = {
        id: database.nextId.grades++,
        name: trimmedName
    };
    
    database.grades.push(newGrade);
    saveDatabase();
    renderGradesList();
    return newGrade;
}

function deleteGrade(id) {
    const assignedSchedules = database.schedules.some(s => s.gradeId === id);
    
    if (assignedSchedules) {
        showAlert('No se puede eliminar el grado/grupo porque está asignado a uno o más horarios', 'error');
        return false;
    }

    database.grades = database.grades.filter(g => g.id !== id);
    saveDatabase();
    renderGradesList();
    return true;
}

// Funciones CRUD para horarios
function addSchedule(gradeId, advisorId) {
    const grade = database.grades.find(g => g.id === gradeId);
    if (!grade) {
        showAlert('El grado/grupo seleccionado no existe', 'error');
        return null;
    }

    if (!database.teachers.some(t => t.id === advisorId)) {
        showAlert('El asesor seleccionado no existe', 'error');
        return null;
    }

    const newSchedule = {
        id: database.nextId.schedules++,
        name: grade.name,
        gradeId: gradeId,
        advisorId: advisorId,
        classes: []
    };
    
    database.schedules.push(newSchedule);
    saveDatabase();
    renderSchedulesList();
    return newSchedule;
}

function deleteSchedule(id) {
    database.schedules = database.schedules.filter(s => s.id !== id);
    saveDatabase();
    renderSchedulesList();
    
    if (currentScheduleId === id) {
        document.getElementById('schedule-viewer').style.display = 'none';
        currentScheduleId = null;
    }
    
    return true;
}

// Funciones CRUD para clases en horarios
function addClassToSchedule(scheduleId, day, time, subject, teacher, room) {
    const schedule = database.schedules.find(s => s.id === scheduleId);
    if (!schedule) {
        console.error('Horario no encontrado para el grupo:', scheduleId);
        showAlert('Error: No se encontró el horario del grupo seleccionado', 'error');
        return false;
    }

    // Verificar si ya existe una clase en este horario
    const existingClassIndex = schedule.classes.findIndex(
        c => c.day === day && c.time === time
    );

    if (existingClassIndex !== -1) {
        if (!confirm('Ya existe una clase en este horario. ¿Desea reemplazarla?')) {
            return false;
        }
        schedule.classes.splice(existingClassIndex, 1);
    }

    // Crear el nuevo objeto de clase
    const newClass = {
        day,
        time,
        subject,
        teacher,
        room: room.trim(),
        scheduleId: scheduleId, // Añadir referencia al horario
        gradeName: database.grades.find(g => g.id === schedule.gradeId)?.name || 'Desconocido'
    };

    schedule.classes.push(newClass);
    saveDatabase();
    
    // Actualizar la vista del horario del maestro si está abierta
    const teacherSelect = document.getElementById('teacher-select');
    if (teacherSelect && teacherSelect.value) {
        const selectedTeacher = database.teachers.find(t => t.id == teacherSelect.value);
        if (selectedTeacher && selectedTeacher.name === teacher) {
            renderTeacherSchedule(parseInt(teacherSelect.value));
        }
    }
    
    return true;
}
function updateClassInSchedule(scheduleId, classIndex, day, time, subject, teacher, room) {
    if (typeof scheduleId !== 'number' || scheduleId <= 0) {
        console.error('ID de horario inválido');
        return false;
    }

    if (typeof classIndex !== 'number' || classIndex < 0) {
        console.error('Índice de clase inválido');
        return false;
    }

    if (!day || !time || !subject || !teacher || !room) {
        console.error('Faltan datos requeridos');
        return false;
    }

    const schedule = database.schedules.find(s => s.id === scheduleId);
    if (!schedule) {
        console.error('Horario no encontrado');
        return false;
    }

    if (classIndex >= schedule.classes.length) {
        console.error('Índice de clase fuera de rango');
        return false;
    }

    const subjectExists = database.subjects.some(s => s.name === subject);
    if (!subjectExists) {
        console.error('La materia no existe');
        return false;
    }

    const teacherExists = database.teachers.some(t => t.name === teacher);
    if (!teacherExists) {
        console.error('El maestro no existe');
        return false;
    }

    try {
        schedule.classes[classIndex] = {
            day: day,
            time: time,
            subject: subject,
            teacher: teacher,
            room: room.trim()
        };
        
        if (!saveDatabase()) {
            console.error('Error al guardar en la base de datos');
            return false;
        }
        
        console.log('Clase actualizada exitosamente');
        return true;
    } catch (error) {
        console.error('Error al actualizar clase:', error);
        return false;
    }
}

function deleteClassFromSchedule(scheduleId, index) {
    const schedule = database.schedules.find(s => s.id === scheduleId);
    if (!schedule || index < 0 || index >= schedule.classes.length) {
        console.error('Clase no encontrada');
        return false;
    }

    schedule.classes.splice(index, 1);
    saveDatabase();
    return true;
}

// Funciones CRUD para restricciones de maestros
function addTeacherRestriction(teacherId, day, time) {
    const teacher = database.teachers.find(t => t.id === teacherId);
    if (!teacher) {
        console.error('Maestro no encontrado');
        return false;
    }

    const exists = teacher.restrictions.some(
        r => r.day === day && r.time === time
    );

    if (exists) {
        showAlert('Esta restricción ya existe para este maestro', 'error');
        return false;
    }

    teacher.restrictions.push({ day, time });
    saveDatabase();
    return true;
}

function deleteTeacherRestriction(teacherId, restrictionIndex) {
    const teacher = database.teachers.find(t => t.id === teacherId);
    if (!teacher || restrictionIndex < 0 || restrictionIndex >= teacher.restrictions.length) {
        console.error('Restricción no encontrada');
        return false;
    }

    teacher.restrictions.splice(restrictionIndex, 1);
    saveDatabase();
    return true;
}

// Funciones de renderizado
function renderTeachersList() {
    const container = document.getElementById('teachers-list');
    container.innerHTML = `
        <div class="list-header">
            <span style="flex: 1;">Nombre</span>
            <span style="width: 200px;">Acciones</span>
        </div>
    `;
    
    if (database.teachers.length === 0) {
        container.innerHTML += '<div class="no-items">No hay maestros registrados</div>';
        return;
    }
    
    database.teachers.forEach(teacher => {
        const assignedSubjects = database.subjects.filter(
            s => s.teacherIds && s.teacherIds.includes(teacher.id)
        ).length;
        
        const item = document.createElement('div');
        item.className = 'list-item';
        
        item.innerHTML = `
            <span style="flex: 1;">${teacher.name}</span>
            <span style="width: 50px; text-align: center;">${assignedSubjects}</span>
            <button data-id="${teacher.id}" class="btn view-restrictions-btn">Restricciones</button>
            <button data-id="${teacher.id}" class="btn btn-danger">Eliminar</button>
        `;
        container.appendChild(item);
    });

    document.querySelectorAll('#teachers-list .view-restrictions-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const teacherId = parseInt(this.getAttribute('data-id'));
            showTeacherRestrictions(teacherId);
        });
    });

    document.querySelectorAll('#teachers-list .btn-danger').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            if (confirm('¿Estás seguro de eliminar este maestro?')) {
                deleteTeacher(id);
            }
        });
    });

    updateTeacherSelectors();
}

function renderSubjectsList() {
    const container = document.getElementById('subjects-list');
    container.innerHTML = `
        <div class="list-header">
            <span style="flex: 2;">Nombre</span>
            <span style="flex: 3;">Maestros</span>
            <span style="width: 180px;">Acciones</span>
        </div>
    `;
    
    if (database.subjects.length === 0) {
        container.innerHTML += '<div class="no-items">No hay materias registradas</div>';
        return;
    }
    
    database.subjects.forEach(subject => {
        const teachers = subject.teacherIds?.map(id => {
            const teacher = database.teachers.find(t => t.id === id);
            return teacher ? teacher.name : 'Desconocido';
        }) || [];
        
        const item = document.createElement('div');
        item.className = 'list-item';
        item.innerHTML = `
            <span style="flex: 2;">${subject.name}</span>
            <span style="flex: 3;">${teachers.join(', ') || 'Sin asignar'}</span>
            <button data-id="${subject.id}" class="btn edit-subject-btn">Editar</button>
            <button data-id="${subject.id}" class="btn btn-danger">Eliminar</button>
        `;
        container.appendChild(item);
    });

    // Agregar event listeners para los botones de edición
    document.querySelectorAll('.edit-subject-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const subjectId = parseInt(this.getAttribute('data-id'));
            openEditSubjectModal(subjectId);
        });
    });
    function openEditSubjectModal(subjectId) {
    const subject = database.subjects.find(s => s.id === subjectId);
    if (!subject) return;

    // Crear el modal dinámicamente
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 500px;">
            <span class="close-modal">&times;</span>
            <h3>Editar Materia: ${subject.name}</h3>
            
            <div class="form-group">
                <label>Maestros asignados:</label>
                <div id="subject-teachers-list" style="margin-top: 10px;"></div>
            </div>
            
            <div class="form-group">
                <label>Agregar maestro:</label>
                <select id="add-teacher-select" class="form-control">
                    <option value="">Seleccionar maestro</option>
                </select>
                <button id="add-teacher-btn" class="btn" style="margin-top: 10px;">
                    <i class="fas fa-plus"></i> Agregar Maestro
                </button>
            </div>
            
            <div style="margin-top: 20px;">
                <button id="save-subject-changes" class="btn btn-primary">
                    <i class="fas fa-save"></i> Guardar Cambios
                </button>
                <button class="btn close-modal" style="margin-left: 10px;">
                    <i class="fas fa-times"></i> Cancelar
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    
    // Llenar el select de maestros
    const teacherSelect = document.getElementById('add-teacher-select');
    teacherSelect.innerHTML = '<option value="">Seleccionar maestro</option>';
    database.teachers.forEach(teacher => {
        if (!subject.teacherIds.includes(teacher.id)) {
            const option = document.createElement('option');
            option.value = teacher.id;
            option.textContent = teacher.name;
            teacherSelect.appendChild(option);
        }
    });

    // Renderizar la lista de maestros actuales
    renderSubjectTeachersList(subject);

    // Configurar eventos
    document.getElementById('add-teacher-btn').addEventListener('click', function() {
        const teacherId = parseInt(teacherSelect.value);
        if (isNaN(teacherId)) return;
        
        if (!subject.teacherIds.includes(teacherId)) {
            subject.teacherIds.push(teacherId);
            renderSubjectTeachersList(subject);
            
            // Actualizar el select de maestros disponibles
            teacherSelect.innerHTML = '<option value="">Seleccionar maestro</option>';
            database.teachers.forEach(teacher => {
                if (!subject.teacherIds.includes(teacher.id)) {
                    const option = document.createElement('option');
                    option.value = teacher.id;
                    option.textContent = teacher.name;
                    teacherSelect.appendChild(option);
                }
            });
        }
    });

    document.getElementById('save-subject-changes').addEventListener('click', function() {
        saveDatabase();
        renderSubjectsList();
        closeAllModals();
        showAlert('Cambios guardados correctamente', 'success');
    });

    // Configurar botones para cerrar el modal
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', closeAllModals);
    });

    modal.style.display = 'flex';
}

function renderSubjectTeachersList(subject) {
    const container = document.getElementById('subject-teachers-list');
    container.innerHTML = '';
    
    if (subject.teacherIds.length === 0) {
        container.innerHTML = '<p>No hay maestros asignados</p>';
        return;
    }
    
    subject.teacherIds.forEach(teacherId => {
        const teacher = database.teachers.find(t => t.id === teacherId);
        if (!teacher) return;
        
        const item = document.createElement('div');
        item.className = 'teacher-item';
        item.style.display = 'flex';
        item.style.justifyContent = 'space-between';
        item.style.alignItems = 'center';
        item.style.padding = '8px';
        item.style.marginBottom = '5px';
        item.style.backgroundColor = '#f5f5f5';
        item.style.borderRadius = '4px';
        
        item.innerHTML = `
            <span>${teacher.name}</span>
            <button data-teacher-id="${teacher.id}" class="btn btn-danger btn-sm remove-teacher-btn">
                <i class="fas fa-times"></i> Eliminar
            </button>
        `;
        
        container.appendChild(item);
    });

    // Configurar eventos para los botones de eliminar
    document.querySelectorAll('.remove-teacher-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const teacherId = parseInt(this.getAttribute('data-teacher-id'));
            const subjectIndex = database.subjects.findIndex(s => s.id === subject.id);
            
            if (subjectIndex !== -1) {
                database.subjects[subjectIndex].teacherIds = 
                    database.subjects[subjectIndex].teacherIds.filter(id => id !== teacherId);
                renderSubjectTeachersList(subject);
                
                // Agregar el maestro de vuelta al select de disponibles
                const teacherSelect = document.getElementById('add-teacher-select');
                const teacher = database.teachers.find(t => t.id === teacherId);
                if (teacher) {
                    const option = document.createElement('option');
                    option.value = teacher.id;
                    option.textContent = teacher.name;
                    teacherSelect.appendChild(option);
                }
            }
        });
    });
}

function closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.remove();
    });
}

    document.querySelectorAll('#subjects-list .btn-danger').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            if (confirm('¿Estás seguro de eliminar esta materia?')) {
                deleteSubject(id);
            }
        });
    });

    updateSubjectSelectors();
}

function renderGradesList() {
    const container = document.getElementById('grades-list');
    container.innerHTML = `
        <div class="list-header">
            <span style="flex: 1;">Nombre</span>
            <span style="width: 120px;">Acciones</span>
        </div>
    `;
    
    if (database.grades.length === 0) {
        container.innerHTML += '<div class="no-items">No hay grados/grupos registrados</div>';
        return;
    }
    
    database.grades.forEach(grade => {
        const item = document.createElement('div');
        item.className = 'list-item';
        item.innerHTML = `
            <span style="flex: 1;">${grade.name}</span>
            <button data-id="${grade.id}" class="btn btn-danger">Eliminar</button>
        `;
        container.appendChild(item);
    });

    document.querySelectorAll('#grades-list .btn-danger').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            if (confirm('¿Estás seguro de eliminar este grado/grupo?')) {
                deleteGrade(id);
            }
        });
    });

    updateGradeSelectors();
}

function renderSchedulesList() {
    const container = document.getElementById('schedules-list');
    container.innerHTML = `
        <div class="list-header">
            <span style="flex: 1;">Grado/Grupo</span>
            <span style="flex: 1;">Asesor</span>
            <span style="width: 150px;">Acciones</span>
        </div>
    `;
    
    if (database.schedules.length === 0) {
        container.innerHTML += '<div class="no-items">No hay horarios registrados</div>';
        return;
    }
    
    database.schedules.forEach(schedule => {
        const grade = database.grades.find(g => g.id === schedule.gradeId);
        const advisor = database.teachers.find(t => t.id === schedule.advisorId);
        
        const item = document.createElement('div');
        item.className = 'list-item';
        item.innerHTML = `
            <span style="flex: 1;">${grade ? grade.name : 'No asignado'}</span>
            <span style="flex: 1;">${advisor ? advisor.name : 'No asignado'}</span>
            <button data-id="${schedule.id}" class="btn edit-btn">Editar</button>
            <button data-id="${schedule.id}" class="btn btn-danger delete-schedule-btn">Eliminar</button>
        `;
        container.appendChild(item);
    });

    document.querySelectorAll('#schedules-list .edit-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            currentScheduleId = id;
            renderScheduleView(id);
        });
    });

    document.querySelectorAll('#schedules-list .delete-schedule-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            if (confirm('¿Estás seguro de eliminar este horario? Esta acción no se puede deshacer.')) {
                deleteSchedule(id);
                showAlert('Horario eliminado correctamente', 'success');
            }
        });
    });
}

function renderAllLists() {
    renderTeachersList();
    renderSubjectsList();
    renderGradesList();
    renderSchedulesList();
}

function updateTeacherSelectors() {
    const teacherSelectors = [
        document.getElementById('subject-teacher'),
        document.getElementById('class-teacher'),
        document.getElementById('schedule-advisor'),
        document.getElementById('teacher-select')
    ];
    
    teacherSelectors.forEach(select => {
        if (select) {
            const currentValue = select.value;
            select.innerHTML = '<option value="">Seleccionar maestro</option>';
            database.teachers.forEach(teacher => {
                const option = document.createElement('option');
                option.value = teacher.id;
                option.textContent = teacher.name;
                select.appendChild(option);
            });
            
            // Restaurar el valor seleccionado si aún existe
            if (currentValue && database.teachers.some(t => t.id == currentValue)) {
                select.value = currentValue;
            }
        }
    });
}

function updateSubjectSelectors() {
    const subjectSelectors = [
        document.getElementById('class-subject')
    ];
    
    subjectSelectors.forEach(select => {
        if (select) {
            select.innerHTML = '<option value="">Seleccionar materia</option>';
            database.subjects.forEach(subject => {
                const teachers = subject.teacherIds?.map(id => {
                    const teacher = database.teachers.find(t => t.id === id);
                    return teacher ? teacher.name : 'Desconocido';
                }) || [];
                
                const option = new Option(
                    `${subject.name} (${teachers.join(', ') || 'Sin asignar'})`,
                    subject.name
                );
                select.add(option);
            });
        }
    });
}

function updateGradeSelectors() {
    const gradeSelectors = [
        document.getElementById('schedule-grade')
    ];
    
    gradeSelectors[0].innerHTML = '<option value="">Seleccionar grado/grupo</option>';
    database.grades.forEach(grade => {
        gradeSelectors[0].innerHTML += `<option value="${grade.id}">${grade.name}</option>`;
    });
}

// Funciones para manejar la interfaz de usuario
function switchTab(tabName) {
    document.querySelectorAll('.nav-item').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    document.querySelector(`.nav-item[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(tabName).classList.add('active');
}

// Configurar modal para agregar/editar clases
function openClassModal(scheduleId, day, time, isEdit = false, classIndex = null) {
    currentScheduleId = scheduleId;
    currentClassIndex = isEdit ? classIndex : null;

    // Configurar título y botones
    document.getElementById('modal-title').textContent = isEdit ? 'Editar Clase' : 'Agregar Clase';
    document.getElementById('delete-class-btn').style.display = isEdit ? 'block' : 'none';

    // Resetear formulario
    const form = document.getElementById('class-form');
    form.reset();
    
    // Configurar selects
    setupSubjectSelect();
    setupTeacherSelect();
    
    // Si es edición, cargar datos existentes
    if (isEdit) {
        loadClassData(scheduleId, classIndex);
    } else {
        // Si es nueva clase, establecer día y hora
        document.getElementById('class-day').value = day;
        document.getElementById('class-time').value = time;
    }
    
    // Mostrar modal
    document.getElementById('class-modal').style.display = 'flex';
    validateForm(); // Validación inicial
}

// Configurar select de materias
function setupSubjectSelect() {
    const select = document.getElementById('class-subject');
    select.innerHTML = '<option value="">Seleccionar materia</option>';
    
    database.subjects.forEach(subject => {
        const option = document.createElement('option');
        option.value = subject.name;
        option.textContent = subject.name;
        
        // Mostrar maestros disponibles
        const teachers = subject.teacherIds
            .map(id => database.teachers.find(t => t.id === id)?.name)
            .filter(Boolean);
        
        if (teachers.length > 0) {
            option.textContent += ` (${teachers.join(', ')})`;
        }
        
        select.appendChild(option);
    });
}

// Configurar select de maestros
function setupTeacherSelect() {
    const select = document.getElementById('class-teacher');
    select.innerHTML = '<option value="">Seleccionar maestro</option>';
    
    database.teachers.forEach(teacher => {
        const option = document.createElement('option');
        option.value = teacher.name;
        option.textContent = teacher.name;
        select.appendChild(option);
    });
}

// Cargar datos de clase existente
function loadClassData(scheduleId, classIndex) {
    const schedule = database.schedules.find(s => s.id === scheduleId);
    if (!schedule || !schedule.classes[classIndex]) return;
    
    const classData = schedule.classes[classIndex];
    document.getElementById('class-subject').value = classData.subject;
    document.getElementById('class-teacher').value = classData.teacher;
    document.getElementById('class-room').value = classData.room;
    document.getElementById('class-day').value = classData.day;
    document.getElementById('class-time').value = classData.time;
}

function validateClassConflicts() {
    const teacher = document.getElementById('class-teacher').value;
    const day = document.getElementById('class-day').value;
    const time = document.getElementById('class-time').value;
    const conflictAlert = document.getElementById('conflict-alert');
    const restrictionAlert = document.getElementById('restriction-alert');
    const suggestionsBox = document.getElementById('suggestions-box');
    
    if (!teacher || !day || !time) return;

    const conflicts = [];
    database.schedules.forEach(schedule => {
        schedule.classes.forEach(cls => {
            if (cls.teacher === teacher && cls.day === day && cls.time === time) {
                if (!(currentClassIndex !== null && 
                      schedule.id === currentScheduleId && 
                      schedule.classes[currentClassIndex] === cls)) {
                    conflicts.push({
                        schedule: schedule.name,
                        subject: cls.subject,
                        room: cls.room
                    });
                }
            }
        });
    });

    const teacherData = database.teachers.find(t => t.name === teacher);
    const isRestricted = teacherData && teacherData.restrictions.some(
        r => r.day === day && r.time === time
    );

    if (conflicts.length > 0) {
        conflictAlert.innerHTML = `
            <strong>¡Conflicto de horario!</strong><br>
            Este maestro ya tiene clase en este horario en:<br>
            ${conflicts.map(c => `${c.schedule} (${c.subject} en ${c.room})`).join('<br>')}
        `;
        conflictAlert.style.display = 'block';
    } else {
        conflictAlert.style.display = 'none';
    }

    if (isRestricted) {
        restrictionAlert.textContent = 'Este maestro tiene restricción en este horario.';
        restrictionAlert.style.display = 'block';
    } else {
        restrictionAlert.style.display = 'none';
    }

    if (conflicts.length > 0 || isRestricted) {
        const availableSlots = findAvailableSlots(teacherData);
        showSuggestionsInForm(availableSlots);
    } else {
        suggestionsBox.innerHTML = '';
    }
}

function closeModal() {
    document.getElementById('class-modal').style.display = 'none';
    document.getElementById('restrictions-modal').style.display = 'none';
}

function deleteCurrentClass() {
    if (confirm('¿Estás seguro de eliminar esta clase?')) {
        if (deleteClassFromSchedule(currentScheduleId, currentClassIndex)) {
            renderScheduleView(currentScheduleId);
            closeModal();
            showAlert('Clase eliminada correctamente', 'success');
        }
    }
}

function renderScheduleView(scheduleId) {
    currentScheduleId = scheduleId;
    const schedule = database.schedules.find(s => s.id === scheduleId);
    if (!schedule) {
        console.error('Horario no encontrado');
        return;
    }

    const grade = database.grades.find(g => g.id === schedule.gradeId);
    const advisor = database.teachers.find(t => t.id === schedule.advisorId);
    
    document.getElementById('current-schedule-name').textContent = grade ? grade.name : 'No asignado';
    document.getElementById('current-schedule-grade').textContent = advisor ? `Asesor: ${advisor.name}` : 'Asesor no asignado';

    const grid = document.getElementById('schedule-grid');
    grid.innerHTML = '';

    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const times = ['7:00-8:00', '8:00-9:00', '9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00'];

    grid.appendChild(document.createElement('div'));
    
    days.forEach(day => {
        const header = document.createElement('div');
        header.className = 'schedule-header';
        header.textContent = day;
        grid.appendChild(header);
    });

    const subjectHours = {};

    times.forEach(time => {
        const timeHeader = document.createElement('div');
        timeHeader.className = 'time-header';
        timeHeader.textContent = time.replace('-', ' - ');
        grid.appendChild(timeHeader);

        days.forEach(day => {
            const cell = document.createElement('div');
            cell.className = 'schedule-cell';
            cell.dataset.day = day;
            cell.dataset.time = time;

            const classIndex = schedule.classes.findIndex(c => c.day === day && c.time === time);
            const classExists = classIndex !== -1;
            const classData = classExists ? schedule.classes[classIndex] : null;

            if (classExists) {
                if (!subjectHours[classData.subject]) {
                    subjectHours[classData.subject] = {
                        count: 0,
                        teacher: classData.teacher
                    };
                }
                subjectHours[classData.subject].count++;

                const classInfo = document.createElement('div');
                classInfo.className = 'class-info';
                
                const teacherConflicts = database.schedules.some(s => 
                    s.classes.some(c => 
                        c.teacher === classData.teacher && 
                        c.day === day && 
                        c.time === time &&
                        !(s.id === scheduleId && c === classData)
                    )
                );
                
                const teacher = database.teachers.find(t => t.name === classData.teacher);
                const isRestricted = teacher && teacher.restrictions.some(
                    r => r.day === day && r.time === time
                );
                
                if (teacherConflicts) classInfo.classList.add('conflict');
                if (isRestricted) classInfo.classList.add('restricted');
                
                classInfo.innerHTML = `
                    <p><strong>${classData.subject}</strong></p>
                    <p>${classData.teacher}</p>
                    <p>${classData.room}</p>
                `;
                cell.appendChild(classInfo);
            }

            const btn = document.createElement('button');
            btn.className = 'add-period-btn';
            btn.textContent = classExists ? 'Editar' : 'Agregar';
            btn.addEventListener('click', () => {
                openClassModal(
                    scheduleId, 
                    day, 
                    time, 
                    classExists, 
                    classExists ? classIndex : null
                );
            });
            cell.appendChild(btn);
            grid.appendChild(cell);
        });
    });

    renderSubjectSummary(subjectHours);

    document.getElementById('schedule-viewer').style.display = 'block';
}

function renderSubjectSummary(subjectHours) {
    const summaryContainer = document.getElementById('subject-summary');
    summaryContainer.innerHTML = '<h3>Resumen de horas por materia:</h3>';
    
    if (Object.keys(subjectHours).length === 0) {
        summaryContainer.innerHTML += '<p>No hay materias asignadas en este horario</p>';
        return;
    }

    const summaryList = document.createElement('div');
    summaryList.style.display = 'flex';
    summaryList.style.flexWrap = 'wrap';
    summaryList.style.gap = '15px';
    
    for (const [subject, data] of Object.entries(subjectHours)) {
        const subjectCard = document.createElement('div');
        subjectCard.style.padding = '10px 15px';
        subjectCard.style.backgroundColor = '#e8f4fc';
        subjectCard.style.borderRadius = '5px';
        subjectCard.style.boxShadow = '0 2px 5px rgba(0,0,0,0.1)';
        
        subjectCard.innerHTML = `
            <p><strong>${subject}</strong></p>
            <p>Maestro: ${data.teacher}</p>
            <p>Horas semanales: ${data.count}</p>
        `;
        
        summaryList.appendChild(subjectCard);
    }
    
    summaryContainer.appendChild(summaryList);
}

// Funciones para manejar restricciones de maestros
function showTeacherRestrictions(teacherId) {
    const teacher = database.teachers.find(t => t.id === teacherId);
    if (!teacher) return;

    const modal = document.getElementById('restrictions-modal');
    const teacherNameSpan = document.getElementById('restriction-teacher-name');
    const teacherIdInput = document.getElementById('restriction-teacher-id');

    teacherNameSpan.textContent = teacher.name;
    teacherIdInput.value = teacherId;
    
    renderRestrictionsList(teacherId);
    modal.style.display = 'flex';
}

function renderRestrictionsList(teacherId) {
    const teacher = database.teachers.find(t => t.id === teacherId);
    if (!teacher) return;

    const container = document.getElementById('restrictions-list');
    container.innerHTML = `
        <div class="list-header">
            <span style="flex: 1;">Día</span>
            <span style="flex: 1;">Horario</span>
            <span style="width: 120px;">Acciones</span>
        </div>
    `;
    
    if (teacher.restrictions.length === 0) {
        container.innerHTML += '<div class="no-items">No hay restricciones para este maestro</div>';
        return;
    }
    
    teacher.restrictions.forEach((restriction, index) => {
        const item = document.createElement('div');
        item.className = 'list-item';
        item.innerHTML = `
            <span style="flex: 1;">${restriction.day}</span>
            <span style="flex: 1;">${restriction.time.replace('-', ' - ')}</span>
            <button data-teacher-id="${teacherId}" data-index="${index}" class="btn btn-danger">Eliminar</button>
        `;
        container.appendChild(item);
    });

    document.querySelectorAll('#restrictions-list .btn-danger').forEach(btn => {
        btn.addEventListener('click', function() {
            const teacherId = parseInt(this.getAttribute('data-teacher-id'));
            const index = parseInt(this.getAttribute('data-index'));
            if (confirm('¿Estás seguro de eliminar esta restricción?')) {
                deleteTeacherRestriction(teacherId, index);
                renderRestrictionsList(teacherId);
                showAlert('Restricción eliminada correctamente', 'success');
            }
        });
    });
}

// Funciones para manejar importación/exportación
async function importTeachers() {
    const fileInput = document.getElementById('import-teachers-excel');
    const statusElement = document.getElementById('teacher-import-status');
    
    if (!fileInput.files || fileInput.files.length === 0) {
        showImportError(statusElement, 'Por favor seleccione un archivo Excel');
        return;
    }

    try {
        const teachers = await importFromExcel(fileInput.files[0], 'teachers');
        
        if (!confirm(`¿Importar ${teachers.length} maestros?`)) {
            return;
        }

        let added = 0;
        let skipped = 0;
        
        for (const teacherName of teachers) {
            const result = addTeacher(teacherName);
            result ? added++ : skipped++;
        }

        showImportSuccess(statusElement, `
            Importación completada:<br>
            - Maestros nuevos: ${added}<br>
            - Duplicados omitidos: ${skipped}
        `);
        
        fileInput.value = '';
        
    } catch (error) {
        showImportError(statusElement, `Error: ${error.message}`);
        console.error('Error en importación:', error);
    }
}

async function importSubjects() {
    const fileInput = document.getElementById('import-subjects-excel');
    const statusElement = document.getElementById('subject-import-status');
    
    if (!fileInput.files || fileInput.files.length === 0) {
        showImportError(statusElement, 'Por favor seleccione un archivo Excel');
        return;
    }

    try {
        const data = await readExcelFile(fileInput.files[0]);
        const subjectsData = processSubjectData(data);
        
        if (!subjectsData || subjectsData.length === 0) {
            showImportError(statusElement, 'El archivo no contiene datos válidos');
            return;
        }

        if (!confirm(`¿Importar ${subjectsData.length} materias?`)) {
            return;
        }

        const results = await processSubjectsImport(subjectsData);
        
        showImportSuccess(statusElement, `
            Importación completada:<br>
            - Materias nuevas: ${results.added}<br>
            - Materias actualizadas: ${results.updated}<br>
            - Registros omitidos: ${results.skipped}<br>
            - Docentes no encontrados: ${results.teacherNotFound}
        `);
        
        fileInput.value = '';
        saveDatabase();
        renderSubjectsList();
        
    } catch (error) {
        console.error('Error en importación de materias:', error);
        showImportError(statusElement, `Error: ${error.message}`);
    }
}

async function readExcelFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                resolve(XLSX.utils.sheet_to_json(firstSheet, { header: 1 }));
            } catch (error) {
                reject(error);
            }
        };
        
        reader.onerror = () => reject(new Error('Error al leer el archivo'));
        reader.readAsArrayBuffer(file);
    });
}

function processSubjectData(excelData) {
    if (excelData.length < 1) return [];

    const headers = excelData[0].map(h => h ? h.toString().trim().toLowerCase() : '');
    const nameCol = headers.findIndex(h => h.includes('nombre') || h.includes('materia'));
    const teacherCol = headers.findIndex(h => h.includes('maestro') || h.includes('profesor') || h.includes('docente'));

    if (nameCol === -1) throw new Error('Se requiere columna "Nombre" o "Materia"');

    return excelData.slice(1).map(row => {
        if (!row || row.length === 0) return null;
        
        const name = row[nameCol] ? row[nameCol].toString().trim() : null;
        if (!name) return null;

        const teachers = teacherCol !== -1 && row[teacherCol] ? 
            row[teacherCol].toString().trim().split(/,\s*/) : [];

        return {
            name: name,
            teachers: teachers.filter(t => t)
        };
    }).filter(item => item);
}

async function processSubjectsImport(subjectsData) {
    const results = {
        added: 0,
        updated: 0,
        skipped: 0,
        teacherNotFound: 0
    };

    for (const item of subjectsData) {
        const teacherIds = [];
        
        for (const teacherName of item.teachers) {
            const teacher = findTeacherByName(teacherName);
            if (teacher) {
                teacherIds.push(teacher.id);
            } else {
                results.teacherNotFound++;
                showAlert(`Docente no encontrado: ${teacherName}`, 'warning');
            }
        }

        const existingIndex = database.subjects.findIndex(
            s => s.name.toLowerCase() === item.name.toLowerCase()
        );

        if (existingIndex >= 0) {
            // Actualizar materia existente
            const existing = database.subjects[existingIndex];
            const newTeacherIds = [...new Set([...existing.teacherIds, ...teacherIds])];
            
            if (newTeacherIds.length > existing.teacherIds.length) {
                database.subjects[existingIndex].teacherIds = newTeacherIds;
                results.updated++;
            }
        } else {
            // Crear nueva materia
            database.subjects.push({
                id: database.nextId.subjects++,
                name: item.name,
                teacherIds: teacherIds
            });
            results.added++;
        }
    }

    return results;
}

async function importGrades() {
    const fileInput = document.getElementById('import-grades-excel');
    const statusElement = document.getElementById('grade-import-status');
    
    if (!fileInput.files || fileInput.files.length === 0) {
        showImportError(statusElement, 'Por favor seleccione un archivo Excel');
        return;
    }

    try {
        const grades = await importFromExcel(fileInput.files[0], 'grades');
        
        if (!confirm(`¿Importar ${grades.length} grados/grupos?`)) {
            return;
        }

        let added = 0;
        let skipped = 0;
        
        for (const gradeName of grades) {
            const result = addGrade(gradeName);
            result ? added++ : skipped++;
        }

        showImportSuccess(statusElement, `
            Importación completada:<br>
            - Grados/Grupos nuevos: ${added}<br>
            - Duplicados omitidos: ${skipped}
        `);
        
        fileInput.value = '';
        
    } catch (error) {
        showImportError(statusElement, `Error: ${error.message}`);
        console.error('Error en importación:', error);
    }
}

function importFromExcel(file, type) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
                
                if (type === 'teachers') {
                    const teachers = [];
                    for (let i = 0; i < jsonData.length; i++) {
                        const row = jsonData[i];
                        if (row && row[0] && typeof row[0] === 'string') {
                            const name = row[0].trim();
                            if (name && !teachers.includes(name)) {
                                teachers.push(name);
                            }
                        }
                    }
                    
                    if (teachers.length === 0) {
                        reject(new Error('No se encontraron nombres válidos en el archivo'));
                        return;
                    }
                    
                    resolve(teachers);
                } 
                else if (type === 'subjects') {
                    const subjects = [];
                    const headers = jsonData[0].map(h => h ? h.toString().trim().toLowerCase() : '');
                    
                    // Validar que tenga al menos columna de nombre
                    if (!headers.includes('nombre') && !headers.includes('materia')) {
                        reject(new Error('El archivo debe contener al menos una columna "Nombre" o "Materia"'));
                        return;
                    }

                    for (let i = 1; i < jsonData.length; i++) {
                        const row = jsonData[i];
                        if (!row || row.length === 0) continue;

                        const subjectName = getCellValue(row, headers, ['nombre', 'materia']);
                        if (!subjectName) continue;

                        const teacherName = getCellValue(row, headers, ['maestro', 'profesor', 'docente']);
                        
                        subjects.push({
                            name: subjectName,
                            teacherName: teacherName
                        });
                    }
                    
                    if (subjects.length === 0) {
                        reject(new Error('No se encontraron materias válidas en el archivo'));
                        return;
                    }
                    
                    resolve(subjects);
                }
                else if (type === 'grades') {
                    const grades = [];
                    for (let i = 0; i < jsonData.length; i++) {
                        const row = jsonData[i];
                        if (row && row[0] && typeof row[0] === 'string') {
                            const name = row[0].trim();
                            if (name && !grades.includes(name)) {
                                grades.push(name);
                            }
                        }
                    }
                    
                    if (grades.length === 0) {
                        reject(new Error('No se encontraron grados/grupos válidos en el archivo'));
                        return;
                    }
                    
                    resolve(grades);
                }
            } catch (error) {
                reject(error);
            }
        };
        
        reader.onerror = function() {
            reject(new Error('Error al leer el archivo'));
        };
        
        reader.readAsArrayBuffer(file);
    });
}

function getCellValue(row, headers, possibleHeaders) {
    for (const header of possibleHeaders) {
        const index = headers.indexOf(header);
        if (index >= 0 && row[index] !== undefined) {
            const value = row[index];
            if (value === null || value === undefined) return null;
            if (typeof value === 'string') return value.trim();
            return value.toString().trim();
        }
    }
    return null;
}

function downloadTeachersTemplate(e) {
    e.preventDefault();
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([['Nombre del maestro'], ['Juan Pérez'], ['María García']]);
    XLSX.utils.book_append_sheet(wb, ws, "Maestros");
    XLSX.writeFile(wb, "plantilla_maestros.xlsx");
}

function downloadSubjectsTemplate(e) {
    e.preventDefault();
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
        ['Materia', 'Maestro(s)'],
        ['Matemáticas', 'Juan Pérez, María García'],
        ['Historia', 'Ana López'],
        ['Ciencias', 'Carlos Ruiz']
    ]);
    XLSX.utils.book_append_sheet(wb, ws, "Materias");
    XLSX.writeFile(wb, "plantilla_materias.xlsx");
}

function downloadGradesTemplate(e) {
    e.preventDefault();
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([['Nombre del grado/grupo'], ['1° Primaria A'], ['2° Primaria B']]);
    XLSX.utils.book_append_sheet(wb, ws, "GradosGrupos");
    XLSX.writeFile(wb, "plantilla_grados_grupos.xlsx");
}

// Funciones para manejar conflictos
function checkAllConflicts() {
    const resultsContainer = document.getElementById('conflicts-results');
    resultsContainer.innerHTML = '<p>Buscando conflictos...</p>';

    const teacherConflicts = {};

    database.schedules.forEach(schedule => {
        schedule.classes.forEach(cls => {
            const key = `${cls.teacher}-${cls.day}-${cls.time}`;
            
            if (!teacherConflicts[key]) {
                teacherConflicts[key] = {
                    teacher: cls.teacher,
                    day: cls.day,
                    time: cls.time,
                    classes: []
                };
            }
            
            teacherConflicts[key].classes.push({
                schedule: schedule.name,
                subject: cls.subject,
                room: cls.room,
                grade: database.grades.find(g => g.id === schedule.gradeId)?.name || 'Desconocido'
            });
        });
    });

    const restrictionConflicts = [];
    database.teachers.forEach(teacher => {
        teacher.restrictions.forEach(restriction => {
            database.schedules.forEach(schedule => {
                schedule.classes.forEach(cls => {
                    if (cls.teacher === teacher.name && 
                        cls.day === restriction.day && 
                        cls.time === restriction.time) {
                        restrictionConflicts.push({
                            teacher: teacher.name,
                            day: restriction.day,
                            time: restriction.time,
                            schedule: schedule.name,
                            subject: cls.subject,
                            room: cls.room,
                            grade: database.grades.find(g => g.id === schedule.gradeId)?.name || 'Desconocido'
                        });
                    }
                });
            });
        });
    });

    const realConflicts = Object.values(teacherConflicts)
        .filter(conflict => conflict.classes.length > 1);

    if (realConflicts.length === 0 && restrictionConflicts.length === 0) {
        resultsContainer.innerHTML = `
            <div class="no-conflicts">
                No se encontraron conflictos en los horarios.
            </div>
        `;
        return;
    }

    let html = '<h3>Resultados de la verificación:</h3>';

    if (realConflicts.length > 0) {
        html += '<h4>Conflictos de horario:</h4>';
        realConflicts.forEach(conflict => {
            html += `
                <div class="conflict-item">
                    <div class="conflict-teacher">Maestro: ${conflict.teacher}</div>
                    <div class="conflict-time">${conflict.day} ${conflict.time.replace('-', ' - ')}</div>
                    <div class="conflict-details">
                        ${conflict.classes.map(c => `
                            <div>
                                <span class="conflict-schedule">${c.schedule} (${c.grade})</span>:
                                ${c.subject} en ${c.room}
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        });
    }

    if (restrictionConflicts.length > 0) {
        html += '<h4>Conflictos con restricciones:</h4>';
        restrictionConflicts.forEach(conflict => {
            html += `
                <div class="conflict-item">
                    <div class="conflict-teacher">Maestro: ${conflict.teacher}</div>
                    <div class="conflict-time">${conflict.day} ${conflict.time.replace('-', ' - ')} (Horario restringido)</div>
                    <div class="conflict-details">
                        <div>
                            <span class="conflict-schedule">${conflict.schedule} (${conflict.grade})</span>:
                            ${conflict.subject} en ${conflict.room}
                        </div>
                    </div>
                </div>
            `;
        });
    }

    resultsContainer.innerHTML = html;
    updateConflictsBadge();
}

function updateConflictsBadge() {
    let conflictCount = 0;
    const teacherConflicts = {};

    database.schedules.forEach(schedule => {
        schedule.classes.forEach(cls => {
            const key = `${cls.teacher}-${cls.day}-${cls.time}`;
            
            if (!teacherConflicts[key]) {
                teacherConflicts[key] = [];
            }
            
            teacherConflicts[key].push(cls);
        });
    });

    conflictCount += Object.values(teacherConflicts)
        .filter(classes => classes.length > 1).length;

    database.teachers.forEach(teacher => {
        teacher.restrictions.forEach(restriction => {
            database.schedules.forEach(schedule => {
                schedule.classes.forEach(cls => {
                    if (cls.teacher === teacher.name && 
                        cls.day === restriction.day && 
                        cls.time === restriction.time) {
                        conflictCount++;
                    }
                });
            });
        });
    });

    const badge = document.getElementById('conflicts-badge');
    badge.textContent = conflictCount;
    badge.style.display = conflictCount > 0 ? 'block' : 'none';
}

// Funciones para sugerencias de horarios
function findAvailableSlots(teacher) {
    const allSlots = [];
    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const times = ['7:00-8:00', '8:00-9:00', '9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00'];

    days.forEach(day => {
        times.forEach(time => {
            const isRestricted = teacher.restrictions.some(
                r => r.day === day && r.time === time
            );
            
            const hasClass = database.schedules.some(schedule => 
                schedule.classes.some(cls => 
                    cls.teacher === teacher.name && 
                    cls.day === day && 
                    cls.time === time
                )
            );

            if (!isRestricted && !hasClass) {
                allSlots.push({ day, time });
            }
        });
    });

    return allSlots;
}

function showSuggestionsInForm(slots) {
    const suggestionsBox = document.getElementById('suggestions-box');
    suggestionsBox.innerHTML = '';

    if (slots.length > 0) {
        let html = '<p><strong>Horarios disponibles sugeridos:</strong></p><ul>';
        slots.slice(0, 5).forEach(slot => {
            html += `<li>${slot.day} ${slot.time} <button class="btn" onclick="fillTimeSlot('${slot.day}', '${slot.time}')">Usar</button></li>`;
        });
        html += '</ul>';
        suggestionsBox.innerHTML = html;
    } else {
        suggestionsBox.innerHTML = '<p>No hay horarios disponibles sugeridos</p>';
    }
}

function fillTimeSlot(day, time) {
    document.getElementById('class-day').value = day;
    document.getElementById('class-time').value = time;
    validateClassConflicts();
}

// Función para generar PDF personalizado
async function generateCustomPDF() {
    if (!currentScheduleId) {
        showAlert('Por favor, visualice un horario antes de generar el PDF', 'error');
        return;
    }

    const schedule = database.schedules.find(s => s.id === currentScheduleId);
    if (!schedule) {
        showAlert('Error: El horario seleccionado no existe', 'error');
        return;
    }

    const grade = database.grades.find(g => g.id === schedule.gradeId);
    const advisor = database.teachers.find(t => t.id === schedule.advisorId);
    
    const fileName = `Horario_${grade?.name.replace(/\s+/g, '_') || 'SinNombre'}.pdf`;

    // Mostrar loader
    showAlert('Generando PDF... Esto puede tomar unos segundos', 'info');
    
    try {
        // Configurar el template del PDF
        const template = document.getElementById('pdf-template');
        const tableBody = document.getElementById('pdf-table-body');
        const summaryContainer = document.getElementById('pdf-summary');
        
        document.getElementById('pdf-grade-name').textContent = grade?.name || 'No asignado';
        document.getElementById('pdf-generation-date').textContent = 
            `Asesor: ${advisor?.name || 'No asignado'} | Generado el: ${new Date().toLocaleDateString()}`;

        // Limpiar y construir la tabla
        tableBody.innerHTML = '';
        const times = ['7:00-8:00', '8:00-9:00', '9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00'];
        const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
        
        const subjectHours = {};
        const subjectColors = {};
        
        // Construir la tabla del horario
        times.forEach(time => {
            const row = document.createElement('tr');
            row.innerHTML = `<td style="padding: 5px; text-align: center; background-color: #f2f2f2; border: 1px solid #ddd; font-size: 10px; font-weight: bold;">${time.replace('-', ' - ')}</td>`;
            
            days.forEach(day => {
                const cell = document.createElement('td');
                cell.style.padding = '3px';
                cell.style.height = '50px';
                cell.style.verticalAlign = 'top';
                cell.style.border = '1px solid #ddd';
                cell.style.fontSize = '9px';
                cell.style.lineHeight = '1.3';
                
                const classInfo = schedule.classes.find(c => c.day === day && c.time === time);
                if (classInfo) {
                    if (!subjectColors[classInfo.subject]) {
                        subjectColors[classInfo.subject] = getRandomLightColor();
                    }
                    
                    if (!subjectHours[classInfo.subject]) {
                        subjectHours[classInfo.subject] = {
                            count: 0,
                            teacher: classInfo.teacher,
                            color: subjectColors[classInfo.subject]
                        };
                    }
                    subjectHours[classInfo.subject].count++;
                    
                    cell.innerHTML = `
                        <div style="background-color: ${subjectHours[classInfo.subject].color}; 
                                   padding: 3px; border-radius: 3px; height: 100%;
                                   font-size: 9px; line-height: 1.3;">
                            <div style="font-weight: bold; margin-bottom: 2px;">${truncateText(classInfo.subject, 20)}</div>
                            <div style="margin-bottom: 2px;">${truncateText(classInfo.teacher, 22)}</div>
                            <div style="font-size: 8px;">Aula: ${classInfo.room}</div>
                        </div>
                    `;
                }
                row.appendChild(cell);
            });
            
            tableBody.appendChild(row);
        });

        // Construir el resumen de materias
        summaryContainer.innerHTML = '<h3 style="font-size: 12px; margin-bottom: 8px;">Resumen de Materias</h3>';
        const summaryList = document.createElement('div');
        summaryList.style.display = 'flex';
        summaryList.style.flexWrap = 'wrap';
        summaryList.style.gap = '10px';
        summaryList.style.fontSize = '10px';
        
        Object.entries(subjectHours).forEach(([subject, data]) => {
            const card = document.createElement('div');
            card.style.backgroundColor = data.color;
            card.style.padding = '6px';
            card.style.borderRadius = '4px';
            card.style.minWidth = '130px';
            card.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
            card.style.marginBottom = '8px';
            card.style.fontSize = '10px';
            card.style.lineHeight = '1.4';
            
            card.innerHTML = `
                <div style="font-weight: bold; margin-bottom: 3px;">${truncateText(subject, 18)}</div>
                <div style="margin-bottom: 2px;">Prof: ${truncateText(data.teacher, 22)}</div>
                <div>Horas: ${data.count}</div>
            `;
            
            summaryList.appendChild(card);
        });
        
        summaryContainer.appendChild(summaryList);

        // Mostrar el template antes de generar el PDF
        document.getElementById('pdf-template-container').style.display = 'block';
        
        // Crear un nuevo documento PDF en orientación horizontal
        const pdf = new window.jspdf.jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: 'a4'
        });

        // Configuración para html2canvas
        const canvasOptions = {
            scale: 2,
            logging: false,
            useCORS: true,
            allowTaint: true,
            scrollX: 0,
            scrollY: 0,
            backgroundColor: '#FFFFFF'
        };

        // Convertir el HTML a imagen usando html2canvas
        const canvas = await html2canvas(template, canvasOptions);
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = 280; // Ancho en mm (formato A4 landscape)
        const imgHeight = canvas.height * imgWidth / canvas.width;
        
        // Agregar el contenido principal al PDF
        pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
        
        // Guardar el PDF
        pdf.save(fileName);
        
    } catch (error) {
        console.error('Error al generar PDF:', error);
        showAlert('Ocurrió un error al generar el PDF: ' + error.message, 'error');
    } finally {
        // Ocultar el template después de generar el PDF
        document.getElementById('pdf-template-container').style.display = 'none';
    }
}

async function generateTeacherPDF(teacherId) {
    const teacher = database.teachers.find(t => t.id == teacherId);
    if (!teacher) {
        showAlert('Error: El maestro seleccionado no existe', 'error');
        return;
    }

    const fileName = `Horario_${teacher.name.replace(/\s+/g, '_')}.pdf`;
    showAlert('Generando PDF...', 'info');

    try {
        // Configurar el template
        const template = document.getElementById('pdf-teacher-template');
        const tableBody = document.getElementById('pdf-teacher-table-body');
        const summaryContainer = document.getElementById('pdf-teacher-summary');
        
        document.getElementById('pdf-teacher-name').textContent = teacher.name;
        document.getElementById('pdf-teacher-generation-date').textContent = 
            `Generado el: ${new Date().toLocaleDateString()}`;

        // Obtener TODAS las clases del maestro (incluyendo todas las materias)
        const teacherClasses = [];
        database.schedules.forEach(schedule => {
            const grade = database.grades.find(g => g.id === schedule.gradeId);
            schedule.classes.forEach(cls => {
                if (cls.teacher === teacher.name) {
                    teacherClasses.push({
                        subject: cls.subject,
                        day: cls.day,
                        time: cls.time,
                        room: cls.room,
                        gradeName: grade ? grade.name : 'Desconocido',
                        scheduleId: schedule.id
                    });
                }
            });
        });

        // Verificar datos en consola
        console.log('Clases del maestro:', teacherClasses);

        // Limpiar y construir la tabla
        tableBody.innerHTML = '';
        const times = ['7:00-8:00', '8:00-9:00', '9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00'];
        const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
        
        const subjectColors = {};
        const allSubjects = new Set(); // Para rastrear todas las materias
        
        times.forEach(time => {
            const row = document.createElement('tr');
            row.innerHTML = `<td style="padding:5px;text-align:center;background-color:#f2f2f2;border:1px solid #ddd;font-size:10px;font-weight:bold">${time.replace('-', ' - ')}</td>`;
            
            days.forEach(day => {
                const cell = document.createElement('td');
                cell.style.padding = '3px';
                cell.style.height = '50px';
                cell.style.verticalAlign = 'top';
                cell.style.border = '1px solid #ddd';
                cell.style.fontSize = '9px';
                cell.style.lineHeight = '1.3';
                
                const classInfo = teacherClasses.find(c => c.day === day && c.time === time);
                if (classInfo) {
                    allSubjects.add(classInfo.subject); // Registrar materia
                    
                    if (!subjectColors[classInfo.subject]) {
                        subjectColors[classInfo.subject] = getRandomLightColor();
                    }
                    
                    cell.innerHTML = `
                        <div style="background-color:${subjectColors[classInfo.subject]};padding:3px;border-radius:3px;height:100%;font-size:9px;line-height:1.3">
                            <div style="font-weight:bold;margin-bottom:2px">${classInfo.subject}</div>
                            <div style="margin-bottom:2px">${classInfo.gradeName}</div>
                            <div style="font-size:8px">Aula: ${classInfo.room}</div>
                        </div>
                    `;
                } else {
                    cell.textContent = ''; // Celda vacía si no hay clase
                }
                row.appendChild(cell);
            });
            tableBody.appendChild(row);
        });

        // Construir resumen COMPLETO con todas las materias
        const summary = {};
        teacherClasses.forEach(cls => {
            if (!summary[cls.subject]) {
                summary[cls.subject] = {
                    totalHours: 0,
                    groups: {}
                };
            }
            
            if (!summary[cls.subject].groups[cls.gradeName]) {
                summary[cls.subject].groups[cls.gradeName] = 0;
            }
            
            summary[cls.subject].groups[cls.gradeName]++;
            summary[cls.subject].totalHours++;
        });

        // Verificar materias en consola
        console.log('Materias registradas:', Array.from(allSubjects));
        console.log('Resumen de horas:', summary);

        // Generar HTML del resumen
        let summaryHtml = '<div style="font-family:Arial;font-size:10pt">';
        summaryHtml += '<h3 style="color:#2c3e50;margin-bottom:10px">Resumen de Materias</h3>';
        
        Object.entries(summary).sort().forEach(([subject, data]) => {
            summaryHtml += `
                <div style="background:#f8f9fa;padding:8px;margin-bottom:10px;border-left:4px solid #3498db;border-radius:4px">
                    <div style="font-weight:bold;margin-bottom:5px">${subject}</div>
                    <div style="font-size:9px;margin-left:10px">`;
            
            // Ordenar grupos alfabéticamente
            Object.entries(data.groups)
                .sort((a, b) => a[0].localeCompare(b[0]))
                .forEach(([group, hours]) => {
                    summaryHtml += `<div>• ${group}: <b>${hours} hora${hours > 1 ? 's' : ''}</b></div>`;
                });
            
            summaryHtml += `
                    </div>
                    <div style="margin-top:5px;font-weight:bold">Total: ${data.totalHours} horas</div>
                </div>`;
        });
        
        summaryHtml += '</div>';
        summaryContainer.innerHTML = summaryHtml;

        // Generar PDF
        document.getElementById('pdf-teacher-template-container').style.display = 'block';
        
        const pdf = new window.jspdf.jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: 'a4'
        });

        const canvas = await html2canvas(template, {
            scale: 2,
            logging: false,
            useCORS: true,
            scrollX: 0,
            scrollY: 0,
            backgroundColor: '#FFFFFF'
        });

        const imgData = canvas.toDataURL('image/png');
        const imgWidth = 280;
        const imgHeight = canvas.height * imgWidth / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
        pdf.save(fileName);
        
    } catch (error) {
        console.error('Error al generar PDF:', error);
        showAlert('Error al generar PDF: ' + error.message, 'error');
    } finally {
        document.getElementById('pdf-teacher-template-container').style.display = 'none';
    }
}

// Función auxiliar (asegúrate de tenerla)
function truncateText(text, maxLength) {
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
}

function getRandomLightColor() {
    const hue = Math.floor(Math.random() * 360);
    return `hsl(${hue}, 60%, 85%)`;
}
// Funciones auxiliares
function buildScheduleBody(classes) {
  const times = ["7:00-8:00", "8:00-9:00", "9:00-10:00", "10:00-11:00", "11:00-12:00", "12:00-13:00"];
  return times.map(time => {
    const row = [time];
    ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"].forEach(day => {
      const cls = classes.find(c => c.day === day && c.time === time);
      row.push(cls ? `${cls.subject}\n${cls.gradeName}\nAula: ${cls.room}` : "");
    });
    return row;
  });
}

function buildSummaryBody(classes) {
  const summary = {};
  classes.forEach(cls => {
    if (!summary[cls.subject]) {
      summary[cls.subject] = { hours: 0, groups: new Set() };
    }
    summary[cls.subject].hours++;
    summary[cls.subject].groups.add(cls.gradeName);
  });
  return Object.entries(summary).map(([subject, data]) => [
    subject,
    Array.from(data.groups).join(", "),
    `${data.hours} horas`
  ]);
}

function buildSummaryArray(classes) {
    const summary = {};
    classes.forEach(cls => {
        if (!summary[cls.subject]) summary[cls.subject] = { hours: 0, groups: new Set() };
        summary[cls.subject].hours++;
        summary[cls.subject].groups.add(cls.gradeName);
    });
    return Object.entries(summary).map(([subject, data]) => [
        subject,
        Array.from(data.groups).join(", "),
        `${data.hours} hrs`
    ]);
}
// Función auxiliar para construir datos de la tabla
function buildScheduleData(classes) {
    const times = ['7:00-8:00', '8:00-9:00', '9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00'];
    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

    return times.map(time => {
        const row = [time];
        days.forEach(day => {
            const cls = classes.find(c => c.day === day && c.time === time);
            row.push(cls ? `${cls.subject}\n${cls.gradeName}\nAula: ${cls.room}` : '');
        });
        return row;
    });
}

// Función auxiliar para el resumen
function buildTeacherSummary(classes) {
    const summary = {};
    
    // Agrupar por materia y grupo
    classes.forEach(cls => {
        if (!summary[cls.subject]) {
            summary[cls.subject] = {
                totalHours: 0,
                groups: {} // Objeto para horas por grupo
            };
        }
        
        if (!summary[cls.subject].groups[cls.gradeName]) {
            summary[cls.subject].groups[cls.gradeName] = 0;
        }
        
        summary[cls.subject].groups[cls.gradeName]++;
        summary[cls.subject].totalHours++;
    });

    let html = '<div style="font-family:Arial;font-size:10pt">';
    html += '<h3 style="color:#2c3e50;margin-bottom:10px">Resumen de Materias</h3>';
    
    // Generar tarjetas por materia
    Object.entries(summary).forEach(([subject, data]) => {
        html += `
            <div style="background:#f8f9fa;padding:8px;margin-bottom:10px;border-left:4px solid #3498db;border-radius:4px">
                <div style="font-weight:bold;margin-bottom:5px">${subject}</div>
                <div style="font-size:9px;margin-left:10px">
                    ${Object.entries(data.groups).map(([group, hours]) => `
                        <div>• ${group}: <b>${hours} hora${hours > 1 ? 's' : ''}</b></div>
                    `).join('')}
                </div>
                <div style="margin-top:5px;font-weight:bold">Total: ${data.totalHours} horas</div>
            </div>`;
    });

    html += '</div>';
    
    return {
        summaryHtml: html,
        summaryHeight: Object.keys(summary).length * 30 + 50 // Ajuste de altura
    };
}


// Funciones auxiliares para generación de PDF
async function loadImageWithRetry(path, maxAttempts) {
    let attempts = 0;
    while (attempts < maxAttempts) {
        try {
            const img = await loadLocalImage(path);
            if (img) return img;
        } catch (e) {
            console.warn(`Intento ${attempts + 1} fallido para cargar ${path}`);
        }
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    console.error(`No se pudo cargar la imagen después de ${maxAttempts} intentos: ${path}`);
    return null;
}

function getTeacherClasses(teacherName) {
    if (!teacherName) return [];
    
    // Obtener todas las clases del maestro con información completa
    const teacherClasses = [];
    
    database.schedules.forEach(schedule => {
        const grade = database.grades.find(g => g.id === schedule.gradeId);
        
        schedule.classes.forEach(cls => {
            if (cls.teacher === teacherName) {
                teacherClasses.push({
                    ...cls,
                    scheduleId: schedule.id,
                    gradeName: grade ? grade.name : 'Desconocido',
                    advisor: database.teachers.find(t => t.id === schedule.advisorId)?.name || 'Desconocido'
                });
            }
        });
    });
    
    return teacherClasses;
}
function setupPdfTemplate(teacher, teacherClasses) {
    const template = document.getElementById('pdf-teacher-template');
    const tableBody = document.getElementById('pdf-teacher-table-body');
    const summaryContainer = document.getElementById('pdf-teacher-summary');
    
    document.getElementById('pdf-teacher-name').textContent = `Horario de ${teacher.name}`;
    document.getElementById('pdf-teacher-generation-date').textContent = 
        `Generado el: ${new Date().toLocaleDateString()}`;

    // Limpiar y construir la tabla
    tableBody.innerHTML = '';
    const times = ['7:00-8:00', '8:00-9:00', '9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00'];
    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    
    const subjectHours = {};
    const subjectColors = {};
    
    times.forEach(time => {
        const row = document.createElement('tr');
        row.innerHTML = `<td style="padding: 5px; text-align: center; background-color: #f2f2f2; border: 1px solid #ddd; font-size: 10px; font-weight: bold;">${time.replace('-', ' - ')}</td>`;
        
        days.forEach(day => {
            const cell = document.createElement('td');
            cell.style.padding = '3px';
            cell.style.height = '50px';
            cell.style.verticalAlign = 'top';
            cell.style.border = '1px solid #ddd';
            cell.style.fontSize = '9px';
            cell.style.lineHeight = '1.3';
            
            const classInfo = teacherClasses.find(c => c.day === day && c.time === time);
            if (classInfo) {
                if (!subjectColors[classInfo.subject]) {
                    subjectColors[classInfo.subject] = getRandomLightColor();
                }
                
                if (!subjectHours[classInfo.subject]) {
                    subjectHours[classInfo.subject] = {
                        count: 0,
                        grade: classInfo.gradeName,
                        color: subjectColors[classInfo.subject]
                    };
                }
                subjectHours[classInfo.subject].count++;
                
                cell.innerHTML = `
                    <div style="background-color: ${subjectHours[classInfo.subject].color}; 
                               padding: 3px; border-radius: 3px; height: 100%;
                               font-size: 9px; line-height: 1.3;">
                        <div style="font-weight: bold; margin-bottom: 2px;">${truncateText(classInfo.subject, 20)}</div>
                        <div style="margin-bottom: 2px;">${truncateText(classInfo.gradeName, 22)}</div>
                        <div style="font-size: 8px;">Aula: ${classInfo.room}</div>
                    </div>
                `;
            }
            row.appendChild(cell);
        });
        
        tableBody.appendChild(row);
    });

    // Construir resumen
    buildSummary(summaryContainer, subjectHours);

    document.getElementById('pdf-teacher-template-container').style.display = 'block';
    return { template, tableBody, summaryContainer };
}

function addLogosToPdf(pdf, logoLeft, logoRight) {
    if (logoLeft) {
        try {
            pdf.addImage(logoLeft, 'PNG', 15, 10, 30, 30);
        } catch (e) {
            console.error('Error al agregar logo izquierdo:', e);
        }
    }
    if (logoRight) {
        try {
            pdf.addImage(logoRight, 'JPEG', pdf.internal.pageSize.width - 45, 10, 30, 30);
        } catch (e) {
            console.error('Error al agregar logo derecho:', e);
        }
    }
}

async function generatePdfContent(template) {
    return await html2canvas(template, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FFFFFF',
        logging: false,
        scrollX: 0,
        scrollY: 0
    });
}

function addMainContentToPdf(pdf, canvas) {
    const imgData = canvas.toDataURL('image/png');
    const imgWidth = 280;
    const imgHeight = canvas.height * imgWidth / canvas.width;
    pdf.addImage(imgData, 'PNG', 10, 40, imgWidth, imgHeight);
}

function buildSummary(container, subjectHours) {
    container.innerHTML = '<h3 style="font-size: 12px; margin-bottom: 8px;">Resumen de Materias</h3>';
    const summaryList = document.createElement('div');
    summaryList.style.display = 'flex';
    summaryList.style.flexWrap = 'wrap';
    summaryList.style.gap = '10px';
    summaryList.style.fontSize = '10px';
    
    Object.entries(subjectHours).forEach(([subject, data]) => {
        const card = document.createElement('div');
        card.style.backgroundColor = data.color;
        card.style.padding = '6px';
        card.style.borderRadius = '4px';
        card.style.minWidth = '130px';
        card.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
        card.style.marginBottom = '8px';
        card.style.fontSize = '10px';
        card.style.lineHeight = '1.4';
        
        card.innerHTML = `
            <div style="font-weight: bold; margin-bottom: 3px;">${truncateText(subject, 18)}</div>
            <div style="margin-bottom: 2px;">Grupo: ${truncateText(data.grade, 22)}</div>
            <div>Horas: ${data.count}</div>
        `;
        
        summaryList.appendChild(card);
    });
    
    container.appendChild(summaryList);
}

// Función para renderizar el horario del maestro
function renderTeacherSchedule(teacherId) {
    const teacher = database.teachers.find(t => t.id === teacherId);
    if (!teacher) {
        showAlert('Maestro no encontrado', 'error');
        return;
    }

    const scheduleViewer = document.getElementById('teacher-schedule-viewer');
    const scheduleName = document.getElementById('teacher-schedule-name');
    const scheduleGrid = document.getElementById('teacher-schedule-grid');
    
    // Configurar encabezado
    scheduleName.textContent = `Horario de ${teacher.name}`;
    scheduleGrid.innerHTML = '';

    // Obtener todas las clases del maestro
    const teacherClasses = [];
    database.schedules.forEach(schedule => {
        const grade = database.grades.find(g => g.id === schedule.gradeId);
        
        schedule.classes.forEach(cls => {
            if (cls.teacher === teacher.name) {
                teacherClasses.push({
                    ...cls,
                    gradeName: grade ? grade.name : 'Desconocido',
                    scheduleId: schedule.id
                });
            }
        });
    });

    if (teacherClasses.length === 0) {
        scheduleGrid.innerHTML = `
            <div class="no-classes">
                <i class="fas fa-calendar-times"></i>
                <p>${teacher.name} no tiene clases asignadas</p>
            </div>
        `;
        scheduleViewer.style.display = 'block';
        return;
    }

    // Crear la tabla de horario con el diseño original
    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const times = ['7:00-8:00', '8:00-9:00', '9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00'];

    // Crear encabezados de columnas
    scheduleGrid.appendChild(createEmptyCell());
    days.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.className = 'schedule-header';
        dayHeader.textContent = day;
        scheduleGrid.appendChild(dayHeader);
    });

    // Crear filas para cada horario
    times.forEach(time => {
        const timeHeader = document.createElement('div');
        timeHeader.className = 'time-header';
        timeHeader.textContent = time.replace('-', ' - ');
        scheduleGrid.appendChild(timeHeader);

        // Crear celdas para cada día
        days.forEach(day => {
            const cell = document.createElement('div');
            cell.className = 'schedule-cell';
            
            // Buscar clase en este día y horario
            const classData = teacherClasses.find(c => c.day === day && c.time === time);
            
            if (classData) {
                const classInfo = document.createElement('div');
                classInfo.className = 'class-info';
                
                // Verificar conflictos
                const hasConflict = checkTeacherConflict(teacher.name, day, time, classData.scheduleId);
                if (hasConflict) classInfo.classList.add('conflict');
                
                classInfo.innerHTML = `
                    <p><strong>${classData.subject}</strong></p>
                    <p>${classData.gradeName}</p>
                    <p>${classData.room}</p>
                    ${hasConflict ? '<span class="conflict-badge">Conflicto</span>' : ''}
                `;
                
                cell.appendChild(classInfo);
            }
            
            scheduleGrid.appendChild(cell);
        });
    });

    scheduleViewer.style.display = 'block';
}

function checkTeacherConflict(teacherName, day, time, currentScheduleId) {
    return database.schedules.some(schedule => 
        schedule.id !== currentScheduleId &&
        schedule.classes.some(cls => 
            cls.teacher === teacherName && 
            cls.day === day && 
            cls.time === time
        )
    );
}

function createEmptyCell() {
    const cell = document.createElement('div');
    cell.className = 'empty-cell';
    return cell;
}

function createClassInfoCard(classData) {
    const card = document.createElement('div');
    card.className = 'class-card';
    
    // Verificar conflictos
    const hasConflict = checkTeacherScheduleConflict(classData);
    if (hasConflict) {
        card.classList.add('conflict');
    }
    
    // Verificar restricciones
    const hasRestriction = checkTeacherRestriction(classData);
    if (hasRestriction) {
        card.classList.add('restricted');
    }
    
    card.innerHTML = `
        <div class="class-subject">${classData.subject}</div>
        <div class="class-grade">${classData.gradeName}</div>
        <div class="class-room">Aula: ${classData.room}</div>
        ${hasConflict ? '<div class="conflict-badge"><i class="fas fa-exclamation-circle"></i> Conflicto</div>' : ''}
        ${hasRestriction ? '<div class="restriction-badge"><i class="fas fa-ban"></i> Restricción</div>' : ''}
    `;
    
    return card;
}

function checkTeacherScheduleConflict(classData) {
    return database.schedules.some(schedule => 
        schedule.id !== classData.scheduleId &&
        schedule.classes.some(cls => 
            cls.teacher === classData.teacher && 
            cls.day === classData.day && 
            cls.time === classData.time
        )
    );
}
function setupTeacherScheduleSelector() {
    const teacherSelect = document.getElementById('teacher-select');
    if (!teacherSelect) return;
    
    // Guardar selección actual
    const currentValue = teacherSelect.value;
    
    // Limpiar y repoblar el selector
    teacherSelect.innerHTML = '<option value="">-- Seleccione un maestro --</option>';
    
    database.teachers.forEach(teacher => {
        const option = document.createElement('option');
        option.value = teacher.id;
        option.textContent = teacher.name;
        
        // Mostrar cantidad de clases asignadas
        const classCount = getTeacherClasses(teacher.name).length;
        if (classCount > 0) {
            option.textContent += ` (${classCount} clases)`;
        }
        
        teacherSelect.appendChild(option);
    });
    
    // Restaurar selección si existe
    if (currentValue && database.teachers.some(t => t.id == currentValue)) {
        teacherSelect.value = currentValue;
    }
    
    // Configurar event listener
    teacherSelect.addEventListener('change', function() {
        if (this.value) {
            renderTeacherSchedule(parseInt(this.value));
        } else {
            document.getElementById('teacher-schedule-viewer').style.display = 'none';
        }
    });
}

function checkTeacherRestriction(classData) {
    const teacher = database.teachers.find(t => t.name === classData.teacher);
    if (!teacher || !teacher.restrictions) return false;
    
    return teacher.restrictions.some(r => 
        r.day === classData.day && 
        r.time === classData.time
    );
}

// Función auxiliar para obtener clases con detalles
function getTeacherClasses(teacherName) {
    if (!teacherName) return [];
    
    const classes = [];
    
    // Buscar en todos los horarios
    database.schedules.forEach(schedule => {
        const grade = database.grades.find(g => g.id === schedule.gradeId);
        
        // Filtrar solo las clases de este maestro
        const teacherClasses = schedule.classes.filter(cls => cls.teacher === teacherName);
        
        // Agregar información adicional
        teacherClasses.forEach(cls => {
            classes.push({
                ...cls,
                gradeName: grade ? grade.name : 'Desconocido',
                scheduleId: schedule.id,
                advisor: database.teachers.find(t => t.id === schedule.advisorId)?.name || 'Desconocido'
            });
        });
    });
    
    return classes;
}

// Configurar el grid de horario
function setupScheduleGrid(gridElement, classes) {
    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const times = ['7:00-8:00', '8:00-9:00', '9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00'];

    // Crear encabezados de días
    gridElement.appendChild(createEmptyCell());
    days.forEach(day => {
        gridElement.appendChild(createHeaderCell(day));
    });

    // Crear filas para cada horario
    times.forEach(time => {
        gridElement.appendChild(createTimeHeaderCell(time));
        
        // Crear celdas para cada día
        days.forEach(day => {
            const cell = document.createElement('div');
            cell.className = 'schedule-cell';
            
            const classData = classes.find(c => c.day === day && c.time === time);
            if (classData) {
                cell.appendChild(createClassInfoElement(classData));
            }
            
            gridElement.appendChild(cell);
        });
    });
}

// Función para crear elemento de información de clase
function createClassInfoElement(classData) {
    const classInfo = document.createElement('div');
    classInfo.className = 'class-info';
    
    // Verificar conflictos
    const hasConflict = checkScheduleConflict(classData);
    if (hasConflict) classInfo.classList.add('conflict');
    
    classInfo.innerHTML = `
        <p class="subject"><strong>${classData.subject}</strong></p>
        <p class="grade">${classData.gradeName}</p>
        <p class="room">Aula: ${classData.room}</p>
        ${hasConflict ? '<p class="conflict-warning">¡Conflicto de horario!</p>' : ''}
    `;
    
    return classInfo;
}

// Verificar conflictos de horario
function checkScheduleConflict(classData) {
    return database.schedules.some(s => 
        s.id !== classData.scheduleId && 
        s.classes.some(c => 
            c.teacher === classData.teacher && 
            c.day === classData.day && 
            c.time === classData.time
        )
    );
}
// Funciones auxiliares
function findTeacherByName(name) {
    if (!name) return null;
    return database.teachers.find(t => t.name.toLowerCase() === name.toLowerCase());
}

function findSubjectByName(name) {
    if (!name) return null;
    return database.subjects.find(s => s.name.toLowerCase() === name.toLowerCase());
}

function showAlert(message, type, persistent = false) {
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.innerHTML = message;
    alert.style.position = 'fixed';
    alert.style.top = '20px';
    alert.style.right = '20px';
    alert.style.padding = '15px';
    alert.style.borderRadius = '5px';
    alert.style.boxShadow = '0 3px 10px rgba(0,0,0,0.2)';
    alert.style.zIndex = '1000';
    alert.style.animation = 'fadeIn 0.5s ease';
    
    if (type === 'success') {
        alert.style.backgroundColor = '#4caf50';
        alert.style.color = 'white';
    } else if (type === 'error') {
        alert.style.backgroundColor = '#f44336';
        alert.style.color = 'white';
    } else if (type === 'info') {
        alert.style.backgroundColor = '#2196F3';
        alert.style.color = 'white';
    } else if (type === 'warning') {
        alert.style.backgroundColor = '#ff9800';
        alert.style.color = 'white';
    }
    
    document.body.appendChild(alert);
    
    if (!persistent) {
        setTimeout(() => {
            alert.remove();
        }, 3000);
    }
    
    return alert;
}

async function loadLocalImage(imagePath) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => {
            console.error(`Error al cargar imagen: ${imagePath}`);
            resolve(null);
        };
        img.src = imagePath;
    });
}

function showImportError(element, message) {
    element.textContent = message;
    element.className = 'import-status import-error';
    element.style.display = 'block';
}

function showImportSuccess(element, message) {
    element.innerHTML = message;
    element.className = 'import-status import-success';
    element.style.display = 'block';
}

function truncateText(text, maxLength) {
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
}

function getRandomLightColor() {
    const hue = Math.floor(Math.random() * 360);
    return `hsl(${hue}, 60%, 85%)`;
}

// Función para renderizar la pestaña de inicio
function renderHomeTab() {
    const homeTab = document.getElementById('inicio');
    if (!homeTab) return;
    
    homeTab.innerHTML = `
        <div class="welcome-container">
            <h1>Bienvenido al Sistema de Horarios</h1>
            <div class="welcome-image">
                <img src="img/escuela.jpg" alt="Imagen de bienvenida" id="welcome-img">
            </div>
            <div class="quick-stats">
                <!-- Las tarjetas se generan dinámicamente -->
            </div>
        </div>
    `;
    
    // Actualiza los contadores
    updateStats();
}

function updateStats() {
    const statsContainer = document.querySelector('.quick-stats');
    if (!statsContainer) return;
    
    statsContainer.innerHTML = `
        <div class="stat-card">
            <i class="fa-solid fa-chalkboard-user"></i>
            <h3>${database.teachers.length}</h3>
            <p>Maestros</p>
        </div>
        <div class="stat-card">
            <i class="fa-solid fa-book"></i>
            <h3>${database.subjects.length}</h3>
            <p>Materias</p>
        </div>
        <div class="stat-card">
            <i class="fa-solid fa-users"></i>
            <h3>${database.grades.length}</h3>
            <p>Grupos</p>
        </div>
        <div class="stat-card">
            <i class="fa-solid fa-calendar-alt"></i>
            <h3>${database.schedules.length}</h3>
            <p>Horarios</p>
        </div>
    `;
}
// Function to initialize quick access buttons
function initQuickAccessButtons() {
    const quickButtons = document.querySelectorAll('.quick-btn');
    
    quickButtons.forEach(button => {
        button.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            switchTab(tabName);
            
            // Close mobile menu if open
            document.querySelector('.sidebar').classList.remove('show');
        });
        
        // Add hover effect
        button.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-3px)';
            this.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
        });
        
        button.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = 'none';
        });
    });
}

// Function to update quick stats counters
function updateQuickStats() {
    document.getElementById('teachers-count').textContent = database.teachers.length;
    document.getElementById('subjects-count').textContent = database.subjects.length;
    document.getElementById('grades-count').textContent = database.grades.length;
    document.getElementById('schedules-count').textContent = database.schedules.length;
}

// Call these functions when the DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initQuickAccessButtons();
    updateQuickStats();
    
    // Also update stats whenever database changes
    // You can add this to your saveDatabase() function
});

// Add this to your saveDatabase() function to keep counters updated
function saveDatabase() {
    try {
        localStorage.setItem('schoolScheduleDB', JSON.stringify(database));
        console.log('Datos guardados correctamente');
        updateQuickStats(); // Add this line
        updateConflictsBadge();
        updateGradeSelectors();
        updateTeacherSelectors();
        updateSubjectSelectors();
        return true;
    } catch (error) {
        console.error('Error al guardar datos:', error);
        showAlert('Error al guardar los cambios. Por favor intenta nuevamente.', 'error');
        return false;
    }
}
// Al cargar la página
const localData = localStorage.getItem('schoolScheduleDB');
if (!localData) {
  // Intentar recuperar de IndexedDB
  const tx = db.transaction('schedules');
  tx.objectStore('schedules').getAll().onsuccess = (e) => {
    if (e.target.result) {
      database = e.target.result;
      renderAllLists();
    }
  };
}
function getTeacherSchedule(teacherId) {
    const teacher = database.teachers.find(t => t.id === teacherId);
    if (!teacher) return [];
    
    const teacherSchedule = [];
    
    // Buscar en todos los horarios de grupos
    database.schedules.forEach(groupSchedule => {
        const group = database.grades.find(g => g.id === groupSchedule.gradeId);
        
        groupSchedule.classes.forEach(classItem => {
            if (classItem.teacher === teacher.name) {
                teacherSchedule.push({
                    day: classItem.day,
                    time: classItem.time,
                    subject: classItem.subject,
                    group: group ? group.name : 'Desconocido',
                    classroom: classItem.room,
                    scheduleId: groupSchedule.id
                });
            }
        });
    });
    
    return teacherSchedule;
}
function setupTeacherSelector() {
    const selector = document.getElementById('teacher-select');
    selector.innerHTML = '<option value="">-- Seleccione un maestro --</option>';
    
    database.teachers.forEach(teacher => {
        const option = document.createElement('option');
        option.value = teacher.id;
        option.textContent = teacher.name;
        
        // Verificar si tiene clases asignadas
        const hasClasses = database.schedules.some(schedule => 
            schedule.classes.some(cls => cls.teacher === teacher.name)
        );
        
        if (hasClasses) {
            option.textContent += ' (Con horario)';
        }
        
        selector.appendChild(option);
    });
    
    selector.addEventListener('change', function() {
        if (this.value) {
            renderTeacherSchedule(parseInt(this.value));
        } else {
            document.getElementById('teacher-schedule-viewer').style.display = 'none';
        }
    });
}
/**
 * Función para depurar y mostrar en consola todas las clases asignadas a un maestro
 * @param {number} teacherId - ID del maestro a depurar
 */
function debugTeacherSchedule(teacherId) {
    // 1. Buscar al maestro en la base de datos
    const teacher = database.teachers.find(t => t.id === teacherId);
    if (!teacher) {
        console.error('❌ Maestro no encontrado con ID:', teacherId);
        return;
    }
    
    console.log(`🔍 Clases asignadas a ${teacher.name}:`);
    
    // 2. Obtener todas las clases del maestro
    const classes = [];
    
    // Recorrer todos los horarios de grupos
    database.schedules.forEach(schedule => {
        // Buscar información del grupo
        const grade = database.grades.find(g => g.id === schedule.gradeId);
        
        // Filtrar clases de este maestro
        schedule.classes.forEach(cls => {
            if (cls.teacher === teacher.name) {
                classes.push({
                    day: cls.day,
                    time: cls.time,
                    subject: cls.subject,
                    room: cls.room,
                    gradeName: grade ? grade.name : 'Desconocido',
                    scheduleId: schedule.id,
                    advisor: database.teachers.find(t => t.id === schedule.advisorId)?.name || 'Desconocido'
                });
            }
        });
    });
    
    // 3. Mostrar resultados en consola
    if (classes.length === 0) {
        console.log('ℹ️ No se encontraron clases asignadas a este maestro');
        console.log('Posibles causas:');
        console.log('- El maestro no está asignado a ninguna materia');
        console.log('- Las materias asignadas no tienen horarios');
        console.log('- Los horarios no tienen clases asignadas');
        return;
    }
    
    console.log(`📅 Total de clases: ${classes.length}`);
    console.log('----------------------------------');
    
    // Mostrar detalle de cada clase
    classes.forEach((cls, index) => {
        console.log(`📌 Clase #${index + 1}`);
        console.log(`   Día: ${cls.day}`);
        console.log(`   Hora: ${cls.time}`);
        console.log(`   Materia: ${cls.subject}`);
        console.log(`   Grupo: ${cls.gradeName}`);
        console.log(`   Aula: ${cls.room}`);
        console.log(`   Horario ID: ${cls.scheduleId}`);
        console.log(`   Asesor: ${cls.advisor}`);
        console.log('----------------------------------');
    });
    
    // 4. Verificación adicional
    console.log('🔎 Verificación adicional:');
    
    // Verificar si el maestro está asignado a materias
    const assignedSubjects = database.subjects.filter(subject => 
        subject.teacherIds.includes(teacher.id)
    );
    
    console.log(`📚 Materias asignadas: ${assignedSubjects.length}`);
    assignedSubjects.forEach(subject => {
        console.log(`   - ${subject.name}`);
    });
}
function getTeacherClassesComplete(teacherName) {
    if (!teacherName) return [];
    
    const classesByGroup = {};
    
    database.schedules.forEach(schedule => {
        const grade = database.grades.find(g => g.id === schedule.gradeId);
        if (!grade) return;
        
        schedule.classes.forEach(cls => {
            if (cls.teacher === teacherName) {
                const groupKey = grade.name;
                
                if (!classesByGroup[groupKey]) {
                    classesByGroup[groupKey] = {
                        groupName: grade.name,
                        classes: []
                    };
                }
                
                classesByGroup[groupKey].classes.push({
                    day: cls.day,
                    time: cls.time,
                    subject: cls.subject,
                    room: cls.room,
                    scheduleId: schedule.id
                });
            }
        });
    });
    
    return Object.values(classesByGroup);
}
function renderTeacherScheduleComplete(teacherId) {
    const teacher = database.teachers.find(t => t.id === teacherId);
    if (!teacher) {
        showAlert('Maestro no encontrado', 'error');
        return;
    }

    const scheduleViewer = document.getElementById('teacher-schedule-viewer');
    const scheduleName = document.getElementById('teacher-schedule-name');
    const scheduleContainer = document.getElementById('teacher-schedule-container');
    
    scheduleName.textContent = `Horario Completo de ${teacher.name}`;
    scheduleContainer.innerHTML = '';

    const groupedClasses = getTeacherClassesComplete(teacher.name);

    if (groupedClasses.length === 0) {
        scheduleContainer.innerHTML = `
            <div class="no-classes">
                <i class="fas fa-calendar-times"></i>
                <p>${teacher.name} no tiene clases asignadas</p>
            </div>
        `;
        scheduleViewer.style.display = 'block';
        return;
    }

    // Crear un horario por grupo
    groupedClasses.forEach(group => {
        const groupHeader = document.createElement('h3');
        groupHeader.className = 'group-header';
        groupHeader.textContent = `Grupo: ${group.groupName}`;
        scheduleContainer.appendChild(groupHeader);

        const groupGrid = document.createElement('div');
        groupGrid.className = 'schedule-grid';
        
        // Configurar grid para este grupo
        setupGroupScheduleGrid(groupGrid, group.classes);
        
        scheduleContainer.appendChild(groupGrid);
    });

    scheduleViewer.style.display = 'block';
}

function setupGroupScheduleGrid(container, classes) {
    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const times = ['7:00-8:00', '8:00-9:00', '9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00'];

    // Crear encabezados
    container.appendChild(createEmptyCell());
    days.forEach(day => {
        const header = document.createElement('div');
        header.className = 'schedule-header';
        header.textContent = day;
        container.appendChild(header);
    });

    // Llenar con clases
    times.forEach(time => {
        const timeCell = document.createElement('div');
        timeCell.className = 'time-header';
        timeCell.textContent = time.replace('-', ' - ');
        container.appendChild(timeCell);

        days.forEach(day => {
            const cell = document.createElement('div');
            cell.className = 'schedule-cell';
            
            const classInfo = classes.find(c => c.day === day && c.time === time);
            if (classInfo) {
                cell.appendChild(createClassCard(classInfo));
            }
            
            container.appendChild(cell);
        });
    });
}